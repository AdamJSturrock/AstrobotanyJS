<h1 align="center"><a href="https://adamjsturrock.github.io/AstrobotanyJS/"><img src="docs/media/hero.jpg" alt="AstrobotanyJS: procedural alien plants for three.js. A row of glowing alien plants stands on the lit horizon of a world in space: a netted coral tree, a lung tree, a floating island, a beating heart bulb, two sky jellies, a weeping tree hung with lights, a fused arch of balls and a rib cage with a lit sac inside"></a></h1>

**AstrobotanyJS grows living alien plants for three.js.** A seed goes in and a plant comes out: its shape, its colours and the way it moves. There are no models or textures to download.

> **Early version.** The API may still change before 1.0, and some families are rougher than others. [What changed](CHANGELOG.md).

## Try it

These run in your browser, on a computer or a phone:

- **[Studio](https://adamjsturrock.github.io/AstrobotanyJS/)**: grow, change, compare and download plants
- **[Gallery](https://adamjsturrock.github.io/AstrobotanyJS/gallery/)**: plant families and parts in pictures
- **[Night garden](https://adamjsturrock.github.io/AstrobotanyJS/play/)**: a tiny game with plants that react to you
- **[Seed tray](https://adamjsturrock.github.io/AstrobotanyJS/seeds/)** and **[seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/)**: plant seeds, breed plants, hear them
- **[Earth twins](https://adamjsturrock.github.io/AstrobotanyJS/twins/)**: type a plant you know and meet its alien twin
- **[Vines](https://adamjsturrock.github.io/AstrobotanyJS/climb/)** and **[effects](https://adamjsturrock.github.io/AstrobotanyJS/fx/)**: grow a vine up a ruin, set off spores and embers
- **[Card plants](https://adamjsturrock.github.io/AstrobotanyJS/cards/)**, **[distant plants](https://adamjsturrock.github.io/AstrobotanyJS/impostors/)** and **[grove](https://adamjsturrock.github.io/AstrobotanyJS/grove/)**: three ways to draw a lot of plants

<p align="center">
<a href="https://adamjsturrock.github.io/AstrobotanyJS/play/"><img src="docs/media/tile-garden.jpg" width="49%" alt="Night garden: a small lit figure among glowing plants that react to it"></a>
<a href="docs/FEATURES.md#rocks-and-minerals"><img src="docs/media/tile-rocks.jpg" width="49%" alt="Alien stones: a geode bowl, an agate cave, agate slices and more"></a>
<a href="docs/LARDER.md"><img src="docs/media/tile-fruit.jpg" width="49%" alt="Alien fruit cut open: honeycomb, a twisted gourd with a helix inside, a scaled egg"></a>
<a href="https://adamjsturrock.github.io/AstrobotanyJS/world/"><img src="docs/media/tile-world.jpg" width="49%" alt="An alien world: mushroom-shaped rocks and pink trees round a lake under a golden sky"></a>
<a href="https://adamjsturrock.github.io/AstrobotanyJS/holo/"><img src="docs/media/tile-holo.jpg" width="49%" alt="Holograms of a flower, a cut fruit and a shower of embers"></a>
<a href="https://adamjsturrock.github.io/AstrobotanyJS/seeds/"><img src="docs/media/tile-seeds.jpg" width="49%" alt="Alien seeds: shells, pods, wings and lanterns"></a>
<a href="https://adamjsturrock.github.io/AstrobotanyJS/elements/"><img src="docs/media/tile-elements.jpg" width="49%" alt="The alien periodic table: rows of glowing invented elements"></a>
<a href="https://adamjsturrock.github.io/AstrobotanyJS/ground/"><img src="docs/media/tile-ground.jpg" width="49%" alt="Alien ground of red moss and rock, with trees whose roots carry light"></a>
<a href="https://adamjsturrock.github.io/AstrobotanyJS/dimensions/"><img src="docs/media/tile-dimensions.jpg" width="49%" alt="Plants born with four or more dimensions"></a>
<a href="docs/SURFACES.md"><img src="docs/media/tile-surfaces.jpg" width="49%" alt="Plants wearing cracked, scaled and pitted skins with real relief"></a>
</p>

## Use it

```sh
npm install three@0.187.0 github:AdamJSturrock/AstrobotanyJS
```

```js
import { createPlant } from 'astrobotanyjs/three/index'

const plant = createPlant({ family: 'netwood', seed: 25 }, { detail: 0.5 })
scene.add(plant)   // it moves by itself
```

Draw with three.js's `WebGPURenderer`, which uses WebGL 2 where there is no WebGPU. It is not on npm yet, so this installs from GitHub. [Getting started](docs/GETTING-STARTED.md) has the next steps.

## Features

<!-- A new feature needs two things: one row in this table, and one section in docs/FEATURES.md for "Read more" to point at.
     Keep the row to one plain sentence. `node --test test/docs.test.mjs` checks the links. -->

| What it does | See it | Read more |
| --- | --- | --- |
| **Families:** more than 1,000 kinds of plant and rock, each with endless species | [Gallery](https://adamjsturrock.github.io/AstrobotanyJS/gallery/) | [Families](docs/FAMILIES.md) |
| **Earth twins:** name a plant on Earth and meet its alien twin | [Twins](https://adamjsturrock.github.io/AstrobotanyJS/twins/) | [Earth twins](docs/FEATURES.md#earth-twins) |
| **Deep time, bone and shells:** alien answers to Earth's lost plants, plants of living bone, and 25 sea shells | [Amber tree](https://adamjsturrock.github.io/AstrobotanyJS/#family=dtamberwood&seed=6) | [Deep time](docs/FEATURES.md#deep-time-bone-and-shells) |
| **Rocks and minerals:** 37 kinds of stone in seven or eight shapes each, with crystals you can see into | [Stormstone](https://adamjsturrock.github.io/AstrobotanyJS/#family=stormstone&seed=101) | [Rocks](docs/FEATURES.md#rocks-and-minerals) |
| **Magic plants:** a doorway tree you can walk through, and 24 more with one rule each | [Magic](https://adamjsturrock.github.io/AstrobotanyJS/magic/) | [Magic](docs/FEATURES.md#magic-plants) |
| **Alien elements:** 128 invented elements and 32 exotic matters to mix and put into a plant | [Elements](https://adamjsturrock.github.io/AstrobotanyJS/elements/) | [Elements](docs/FEATURES.md#alien-elements) |
| **300 leaves:** any leafy plant can wear any of them, and drop them | [Leaves](https://adamjsturrock.github.io/AstrobotanyJS/leaves/) | [Leaves](docs/FEATURES.md#leaves-and-litter) |
| **Fine surfaces:** any plant can wear bark, scales, velvet, frost or 20 more skins, with real relief and light inside | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Surfaces](docs/SURFACES.md) |
| **Life:** plants breathe, sway, glow, flinch, grow up and change with the seasons | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Life](docs/FEATURES.md#life) |
| **Worlds:** a planet's star, ground and gravity decide what grows there | [Ice moon](https://adamjsturrock.github.io/AstrobotanyJS/#world=Ice%20moon) | [Worlds](docs/FEATURES.md#worlds) |
| **Whole worlds:** one number makes a planet you can walk, with its sky, water, weather and forests | [Walk one](https://adamjsturrock.github.io/AstrobotanyJS/world/) | [Worlds](docs/WORLDS.md) |
| **42 planets:** each with its own biomes, and a reason its plants look that way | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Planets](docs/PLANETS.md) |
| **Four dimensions:** turn any plant through a direction you cannot point in, or grow one of 38 born with four to 32 | [Dimensions](https://adamjsturrock.github.io/AstrobotanyJS/dimensions/) | [Dimensions](docs/DIMENSIONS.md) |
| **Hybrids:** splice two families into one plant | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Hybrids](docs/FEATURES.md#hybrids) |
| **Living ground:** 35 alien grounds, and roots that carry light between plants | [Ground](https://adamjsturrock.github.io/AstrobotanyJS/ground/) | [Ground](docs/FEATURES.md#living-ground) |
| **Ground that gives way:** footprints in all 35 grounds, each with its own answer: fire under ash, plates that tip, moss that springs back | [Footprints](https://adamjsturrock.github.io/AstrobotanyJS/press/) | [Press](docs/PRESS.md) |
| **Holograms:** any plant, stone or fruit as projected light, in 24 looks | [Hologram hall](https://adamjsturrock.github.io/AstrobotanyJS/holo/) | [Holograms](docs/HOLOGRAMS.md) |
| **Fields:** forests to the horizon, millions of plants | [Field](https://adamjsturrock.github.io/AstrobotanyJS/#field) | [Fields](docs/FEATURES.md#fields) |
| **Triangle limit:** say how many triangles a plant may have | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Triangle limit](docs/FEATURES.md#triangle-limit) |
| **Card plants:** a whole plant in about 600 triangles | [Cards](https://adamjsturrock.github.io/AstrobotanyJS/cards/) | [Card plants](docs/FEATURES.md#card-plants) |
| **Impostors:** far plants as flat pictures of two triangles | [Impostors](https://adamjsturrock.github.io/AstrobotanyJS/impostors/) | [Impostors](docs/FEATURES.md#impostors) |
| **Vines:** click a wall, rock or tree and a vine climbs it | [Climb](https://adamjsturrock.github.io/AstrobotanyJS/climb/) | [Vines](docs/FEATURES.md#vines) |
| **Play:** plants snap, hide, follow and spit, and can be picked | [Night garden](https://adamjsturrock.github.io/AstrobotanyJS/play/) | [Play](docs/FEATURES.md#play) |
| **Burn, freeze, infect:** it spreads along the branches and can be cured | [Try it](https://adamjsturrock.github.io/AstrobotanyJS/afflict/) | [Afflictions](docs/FEATURES.md#burn-freeze-infect) |
| **Bleeding:** cut a plant and it bleeds one of 16 liquids | [Bleed](https://adamjsturrock.github.io/AstrobotanyJS/bleed/) | [Bleeding](docs/FEATURES.md#bleeding) |
| **Effects:** spores, pollen, embers and bubbles | [Effects](https://adamjsturrock.github.io/AstrobotanyJS/fx/) | [Effects](docs/FEATURES.md#effects) |
| **Colliders:** find the trunks and limbs a player touches | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Colliders](docs/FEATURES.md#colliders) |
| **Plants from words:** describe a plant and get it | [Seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/) | [Words](docs/FEATURES.md#plants-from-words) |
| **Breeding:** cross plants, with hidden traits and rarity | [Seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/) | [Breeding](docs/FEATURES.md#breeding) |
| **Voices:** every species has its own sound | [Seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/) | [Voices](docs/FEATURES.md#voices) |
| **Seeds:** hold one, watch it become its plant, or send its code to a friend | [Seed tray](https://adamjsturrock.github.io/AstrobotanyJS/seeds/) | [Seeds](docs/FEATURES.md#seeds) |
| **Fruit on every plant:** pick it, cut it along any line, take out its real seed | [Slice](https://adamjsturrock.github.io/AstrobotanyJS/slice/) | [Harvest](docs/HARVEST.md) |
| **The slow knife:** cut anything from the pantry, with its own inside, or soap that curls, honeycomb that strings, glass over a molten core; draw the blade down and feel it give | [Cut](https://adamjsturrock.github.io/AstrobotanyJS/cut/) | [Knife](docs/KNIFE.md) |
| **Fruit to cut open:** 24 alien fruits with real chambers inside | [Glimquat](https://adamjsturrock.github.io/AstrobotanyJS/#family=glimquat&seed=101) | [Fruit](docs/LARDER.md) |
| **Alien gorge and reef:** fly through a canyon thick with moss, then dive under its river into a coral reef, full of plants that notice you | [Gorge](https://adamjsturrock.github.io/AstrobotanyJS/gorge/), [Reef](https://adamjsturrock.github.io/AstrobotanyJS/gorge/?place=reef) | [Gorge](docs/GORGE.md) |
| **Plants that grow food:** noodle vines, candyfloss, egg clutches, cheese, dumplings and more, each cut open to its own inside | [Noodle vine](https://adamjsturrock.github.io/AstrobotanyJS/#family=noodlevine&seed=3) | [Food plants](docs/FOOD-PLANTS.md) |
| **Steady frame rate:** scenes lighten themselves on a slow phone and sharpen again when they can | [A world with its numbers](https://adamjsturrock.github.io/AstrobotanyJS/world/?seed=16&stats) | [For games](docs/GAMES.md#hold-the-frame-rate) |
| **Kitchen:** 30 kinds of alien meal, cooked from a seed out of what the plants bear, on living plates and bowls, to share or save as a GLB | [Kitchen](https://adamjsturrock.github.io/AstrobotanyJS/kitchen/) | [Kitchen](docs/KITCHEN.md) |
| **Pantry:** every fruit, vegetable, seed, egg, herb and spice, more than 3,000 of them, each with its plant | [Pantry](https://adamjsturrock.github.io/AstrobotanyJS/pantry/) | [Pantry](docs/FEATURES.md#pantry) |
| **Pith & Fury:** a one-finger game of slicing alien fruit, with guests from any plant in every run | [Play it](https://adamjsturrock.github.io/AstrobotanyJS/ninja/) | [The game](docs/FEATURES.md#pith--fury) |
| **Sawing:** cut a plant through and see its alien wood | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Sawing](docs/FEATURES.md#sawing) |
| **Switches:** turn any feature on or off, and see what each file format carries | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Switches](docs/EXPORTS.md) |
| **Engine plugins:** Godot and Blender, plus Unity and Unreal ones not yet run in their editors | None yet | [Engines](docs/ENGINES.md) |
| **Export:** Blender, Godot, Unity, Unreal and common 3D files | [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) | [Export](docs/EXPORT.md) |
| **Spawn mod:** plants for Spawn games, not yet tried on Spawn itself | None yet | [Spawn](docs/SPAWN.md) |

## Docs

- **Start:** [Getting started](docs/GETTING-STARTED.md), [the Studio](docs/STUDIO.md), [feature tour](docs/FEATURES.md)
- **Build with it:** [plants in games](docs/GAMES.md), [export](docs/EXPORT.md), [every function](docs/API.md), [examples](examples/)
- **Understand it:** [how it works](docs/HOW-IT-WORKS.md), [families](docs/FAMILIES.md), [Earth's plants, answered](docs/EARTH.md)
- **Add to it:** [add a family](docs/ADD-A-FAMILY.md), [development](docs/DEV.md)
- **For AI coding agents:** [AGENTS.md](AGENTS.md)
- [All docs](docs/README.md)

## Contributing

You do not need to write code: share a strange plant in a [plant idea issue](https://github.com/AdamJSturrock/AstrobotanyJS/issues/new?template=plant-idea.yml). To build one, read [Add a family](docs/ADD-A-FAMILY.md) and [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports are welcome. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Thanks

- **[ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree)** by SamG-Coder (MIT), a procedural tree library for three.js. The twins of Earth's trees start from its species recipes and the way it grows trunks, branches and leaves, and our table of Earth plants comes from it. [How we use it](docs/KIN.md).
- **[Onyro Tools](https://github.com/Onyro/onyro-tools)** by Anthony Kyriazis (MIT). Heartcages, Surgespires, Lacecrowns, Ruffmasts and Mazevaults grow from it, and his beautiful reef creatures inspired a few others. Thank you, Anthony!
- **TreeGen** by SamG-Coder (MIT). The Spawn mod's menu is adapted from it.

## Licence

**Plants you make:** use the plants, pictures and files you make in free and commercial projects. Include the [MIT licence](LICENSE) with any plant files you pass on. Credit is optional, but a mention or a link to what you made is always welcome.

**Code:** [MIT](LICENSE). Keep the licence with any copy of the code. Parts from ProcThreeTree and Onyro Tools keep their own MIT notices in [THIRD_PARTY.md](THIRD_PARTY.md), so keep that file too.
