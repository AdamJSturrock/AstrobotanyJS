<h1 align="center"><a href="https://adamjsturrock.github.io/AstrobotanyJS/"><img src="docs/media/hero.jpg" alt="AstrobotanyJS: procedural alien plants for three.js. A row of glowing alien plants stands on the lit horizon of a world in space: a netted coral tree, a lung tree, a floating island, a beating heart bulb, two sky jellies, a weeping tree hung with lights, a fused arch of balls and a rib cage with a lit sac inside"></a></h1>

<p align="center">
  <a href="https://adamjsturrock.github.io/AstrobotanyJS/"><strong>Open the Studio</strong></a> &nbsp;·&nbsp;
  <a href="https://adamjsturrock.github.io/AstrobotanyJS/gallery/">Gallery</a> &nbsp;·&nbsp;
  <a href="#use-it">Use it</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="docs/EARTH.md">Earth's plants, answered</a> &nbsp;·&nbsp;
  <a href="LICENSE">MIT</a>
</p>

<p align="center"><img src="docs/media/hero-day.jpg" alt="The same kind of row by day: a two-tiered parasol tree, a coral tree with anemone crowns, a giant puffball, striped anemones, pitcher plants, netted stinkhorns, an orchid, a glowing shrub, a hedgehog bush and glass fingers"></a></p>

A seed goes in and a plant comes out: trunk, roots, crowns, tendrils, skin, colour and the way it moves. Nothing is modelled by hand and nothing is downloaded. Every seed is a new species, and **925 families** shape what those species can be: trees, corals, flowers, grasses, mushrooms, climbers, carnivores, things that float, things that roll, and things that are half animal.

The plants are alive. Trunks breathe, crowns beat like jellyfish, arms trail in the current, light runs up the stems and out through the roots, and the shy ones flinch when you touch them. All of it happens on the graphics card, so a plant costs nothing to animate.

> **Early version.** The API may still change before 1.0, and some families are rougher than others. [What changed](CHANGELOG.md).

## Why

Games, films and toys set on other worlds usually fill them with recoloured Earth plants, or with a handful of alien plants modelled one at a time. Neither feels like a real ecosystem. AstrobotanyJS grows plants that answer to every group of Earth's plants, from palms and orchids to mosses and kelp, plus corals and fungi, with an alien answer to each. Give it a planet and it grows that planet's flora: one coherent look, decided by the planet's star, ground and gravity.

## The Studio

<p align="center"><img src="docs/media/studio.jpg" width="49%" alt="The Studio editing a sky jelly at night, with the field guide on the left and dials for shape, life and light on the right"> <img src="docs/media/review.jpg" width="49%" alt="The Review wall: shelves of plants from a red dwarf jungle world"></p>

**[Open the Studio](https://adamjsturrock.github.io/AstrobotanyJS/)** in a current Chrome, Edge or Safari, on a computer or a phone. It draws with WebGPU, or WebGL 2 where there is none. On a slower device it lowers sharpness, shadows and detail until it runs smoothly, and the badge under the plant's name says which detail you are looking at. It loads about 0.7 MB for its first plant, then fetches each family's code the first time you grow it.

- **Grow:** pick a family from the field guide, then press **Space** for a new species. Every part has a picture, every dial can be typed, held with its pin or re-rolled by group, and Undo goes back a hundred steps. Watch a plant grow from a sprout, step through its seasons, stand a person beside it for scale, or look at it as clay, as light alone or as a silhouette.
- **Field:** a world's plants as a forest, from walking among them to flying kilometres above, each plant in its own rhythm.
- **Review:** shelves of live plants drawn at the same size and in the same light, so you can compare dozens at once: one of every family, 96 of one family, variations of the plant you are editing, crosses, hybrids, or a whole planet's flora.
- **Worlds:** choose a planet and everything you grow comes from that world, under its own sky.
- **3D Pipeline & Export Studio:** preview live skeletal rigs (**Bones**) and collision capsules (**Colliders**), then export rigged or morph-animated GLB/glTF, rigged FBX 7.4, OBJ + MTL + baked PBR texture maps (BaseColor, Emissive, ORM, Normal), USDZ, PLY, STL, Multi-LOD bundles, animated sprite sheets, or ready-to-import Engine Kits for **Blender, Godot, Unity, Unreal Engine, and Three.js**. Every family exports with real branches that bend apart, and the Wind clip is fitted to the plant's own movement. Also includes a local loopback bridge (`npm run bridge`).

## What it can grow

<p align="center"><img src="docs/media/families.jpg" alt="All 925 families, one picture each"></p>

<p align="center"><strong><a href="https://adamjsturrock.github.io/AstrobotanyJS/gallery/">Browse the gallery</a></strong>: every family and every part in pictures. Pick one to open it in the Studio.</p>

By the Earth plants they answer to: 196 trees, 134 flowers, 84 mushrooms and fungi, 71 corals and anemones, 63 fruit, 50 vegetables, 46 shrubs, 36 climbers, 34 grasses and reeds, 30 cacti and succulents, 26 ferns, 26 carnivores and more (some count under two). 157 answer to nothing on Earth. A few of the kinds:

| Kind | Some of its families |
| --- | --- |
| Canopy | Netwoods (hollow netted trunks with anemone crowns), Fanmasts that hold one flat fan of lit paddles, Wyrmroots (colossal looping roots with no tree), Lungtrees, Weepers, Parasols, Spirewoods, Plumepalms, Bottlewoods, Helixwoods that braid and loop through themselves, Cordwoods, Clubtowers, Paddlefires, Stiltcrowns, Coneblooms, Trunkfruits that fruit straight off the bark, Catkinwoods, Wingseeds, Fanwoods, Wheelwoods hung with stacks of spoked wheels, Oneleaves (one colossal veined leaf that is the whole plant) |
| Earth's trees, made strange | Chimespires (spruces hung with glass chimes), Peelbirches, Broodoaks whose dome is bunches of clear egg sacs, Lowering banyans, Jellyblossoms, Scaletails, Bleedcrowns, Quivertrees, Shaggyarms, Bonepines, Stackcypresses, Fireleaf maples, Ribbongums, Pillar giants with lit rooms in their sides, Tierpines, Silkpuffs |
| Twins of Earth's trees | A hundred Earth trees, each grown in its own species' form and then turned alien: Hoarfirs from the blue spruce, Gloamoaks from the English oak, Tidefronds from the coconut palm, Unfurlers, Cisternwoods, Mournveils, Duneswords, Stiltwalkers, Handmaples, Scrollwoods, Tasselalders, Spongeoaks, Sinewbeams, Rainveils, Pillarwells, Finwalls, Brewplums, Tanglefigs, Ribbonbirches, Bellcherries, Flamewicks, Trusshearts, Lampcups, Flametops, Sparkbarks, Puffsilks, Clubspires, Curtainspires, Urchinlarches, Bellpines, Candlepads, Emberbrushes, Candelanemones, Rosarywhips, Sunshields, Threadskirts, Combjars, Lampshafts, Peltpalms, Ghostplanes, Clawgnarls, Plumewands, Circlewardens, Forgebraids, Forkfans, Heartbuds, Whistlethorns, Fanspurs, Chimechains, Pollenclouds, Agewrights, Curtainhalls, Candleflames, Archwalkers, Hollowgnarls, Scaleserpents, Tierwheels, Shiverclones, Prismbarks, Whirlmaples, Tidegrapes, Candlespires, Catkinveils, Moonkoru, Scribblegums, Syrupwoods, Lanternburrs, Watercompasses, Curtaincedars, Cliffbrushes, Starcores, Lampgroves (sweet oranges whose fruit turn to lamps), Chalicewoods, Heraldhorns, Burstgums, Gillcedars, Kneewaders, Tailfirs, Starpines, Flamecolumns, Embercones, Ambercolumns, Manepines, Padcrowns, Eggpines, Roselarches, Wheelnuts, Husklights, Coilthorns, Wingkeys, Earcoils, Scrollbirches, Belljellies, Frillbeeches, Capoaks, Silkbottles, Hivewoods hung with lit combs, Knobpalms, Dropdates, Candlequivers |
| Reef | Tallycorals, Driftcorals, Sea fans, Staghorns, Anemones, Kelps, Redveils, Ribbon beds, Sea lilies, Sea pens, Soft trees, Veil bells, Raftferns, Combweeds, Tube sponges, Brain domes, Shelf reefs, Organ pipes, Flutedanemones, Discanemones furred with short glowing tentacles, Filamentcups rimmed with lit filaments, Coralblooms that flower at every tip, Siphoncolonies of clear flasks that breathe in turn, Frilledcolumns stacked with ruffled collars, Bowlcorals |
| Bloom | Starblooms, Maskflowers, Spiretowers, Chandeliers, Lotuses, Sporeglobes, Crownfires, Batveils, Clawblooms, Pinwheels, Coilsprays, Silkpoppies, Hoodlamps (a lit spike in a breathing hood), Carrionstars, Maws (one enormous warted bloom round a bowl of lit spikes), Spiralroses wound in golden-angle spirals, Bellcurtains hung in translucent chandelier tiers, Eyeblooms that blink when you come near, Starbursts like frozen fireworks of tiny star flowers, Moth orchids, Lilytowers, Veilpoppies of crumpled silk, Sunwheels whose heads turn together towards the light, Passionflowers, Fringeblooms, Cupclusters brimming with liquid light, Prismblooms whose bevelled crystal petals split the light, Anemoneblooms whose petals run out into tentacles |
| Meadow and thicket | Coilferns, Emberbushes, Cushion mosses, Lanternreeds, Featherreeds, Bladefans, Bubblegrasses, Corkrushes, Glassgrasses, Pipereeds, Pelts, Glowcarpets, Fountainbushes, Quillbushes, Pencilbushes, Domescrubs, Puffbushes, Thornknots, Fanleaves, Starpods, Gourdlings, Podrattles, Lanternhusks, Cloudheads, Fractalheads (heads of heads of heads on one golden spiral), Cranebills, Umbelcages, Spiralheads, Glowmats heaped with waves of tiny lit rosettes, Runnerweeds walking out over the ground on lit runners, Leafhands of huge mismatched leaves from one crown, Leaftowers of leaves wrapped into a spiral spire |
| Crops and gardens | Grainfields, Orchardballs, Vinerows, Gourdfields, Rootcrops, Hedgewalls clipped into walls, spirals and knots, Bamboogroves, Herbpots |
| Mire and dryland | Pitchers, Snapjaws, Dewlashes, Ribcolumns, Rosettes, Living stones, Beadweeds, Coilcacti, Shardplants, Stoneblooms, Pipelures, Combheads, Straplings, Crownlotuses (mire pads beneath blown-glass chalices), Nightblooms (gnarled desert caudexes that burst open at night) |
| Armoured | Razorpalms, Hookcages, Glassbriars, Ironbarks, Sawgrass, Spinegourds, Caltrops, Needlefans; any species can grow thorns, barbs, hooks and plates |
| Hunters | Snaptraps that slam shut, Lungers that rear and strike, Lashers, Groundmaws (rings of teeth flush with the dust), Swarmmouths, Jawtrees, Gulpbladders, Netvines |
| Mushrooms | More than twenty kinds, from Glassdomes and Toothfalls to Brackets, Sporelamps, Tuftglows, Ringwalks, Sailcaps and Sporemothers, plus Fairyrings (rings of lit caps round a dead heart), Petalfungi of layered petal brackets, and Netcarpets of creeping lit mycelium |
| Adrift | Tumblers that roll, Skybells that swim through the air, Skerries (floating islands), Kites, Chainlings, Paraseeds, Whirligigs, Driftbladders, Planktides, Raftweeds, Tankstars (rosettes that hold a lit pool and never touch the ground), Leafswarms (rootless flocks of leaves linked by lit threads) |
| Half alive | Heartbulbs that pump light into their roots, Frillbacks (sea slugs that photosynthesise), Clamworts that snap shut, Murmurs (fields of listening organs), Orbweavers that hold a light in a web, Ribvaults that breathe, Backbones, Moults that step out of their skins, Pockbacks that raise a seedling in every pit, Beckoners, Cradlehangs, Eggbeds, Gutvines, Saclings, Tonguebeds, Orbstacks, Starcreeps that walk on lit tube feet, Flocktrees whose leaves beat their wings, Lureworts |
| Climbers | Wallvines and Ruinvines, each growing over a ruin, stone or dead trunk of its own, and Skyvines that climb nothing at all; Cradles, balls of forks that grip a dying tree and drink from it |
| Geometry | Cubeblooms, Toruses, Coilspires, Primals, Polyblooms, Tetrabushes, Gridwoods, Stairtrees, Prismreeds, Combtrees, Spongecubes, Geodomes, Foldferns, Holeblooms whose heart is a black sphere in a blazing ring, Moebiusleaves, Kleinpods shaped as Klein bottles, Knotvines tied in exact torus knots, Toroids, Crochetleaves, Spirographs, Penrose rosettes tiled without ever repeating; any species can take square limbs, cut faces, right angles and stair steps |
| Strange matter | Frothcorals, Spawnwillows hung with lit frogspawn, Soapblooms, Opalferns, Shellbushes, Foambushes, Emberspines, Rimewoods of rime ice, Geodepods, Magmalilies (obsidian petals cracked over molten cores and dripping lava), Basaltpipes venting plumes of glowing gas, Pumiceballs lit with fire inside their holes, Slagvines beaded with molten drops, Ironferns of rusted iron throwing sparks, Geyserhorns ringed with mineral terraces, Lichenrocks blooming with stone flowers, Meteorblooms bursting from cracked iron meteorites; any species can be made of lava, frost, crystal, sheen, bubbles or wet |
| Singularities | Plants grown round miniature black holes that bend light into Einstein rings: Gravitywells with veined lensing hoods, Holefruits (orchard trees hung with multi-coloured singularities), Singularity vines beaded with touching accretion discs, Tidalcages (ribbed armillary cages cradling event horizons) |

Every family answers to something on Earth and then does something nothing on Earth does. [Earth's plants, answered](docs/EARTH.md) maps all 64 orders of flowering plants, the conifers, ferns, mosses, fungi and corals to their alien families.

## Alive

<p align="center"><img src="docs/media/life.jpg" alt="Three strips: a tree growing from a sprout, the same tree through four seasons, and a plant beating and breathing under water"></p>

Each plant carries a temperament as part of its genome:

| | |
| --- | --- |
| **Breathing, heartbeat, throb** | Stems swell as a wave climbs them, heads squeeze like a jellyfish, whole bodies knock twice and rest |
| **Restless, rim wave** | Arms search by themselves; a wave runs round every rim like a crowd in a stadium |
| **Touch** | A touched plant flinches: tips shrink, curl up, close or bristle, the trunk ducks away, or the whole plant sinks into the ground, and its light flares or goes dark. Bold ones lean in instead. Each snaps fast or wilts slowly and recovers in its own time; some pass the flinch along as a wave, feel your footsteps, or learn that you are harmless |
| **Light** | Pulses run outwards along every stem, root and arm, as soft waves or darting sparks, in either direction; rims light in turn; lamps wink; veins glow under the skin |
| **Float, wander, tumble, spin** | Plants without roots drift, bob and tilt, roll across the ground, or turn like rotors, with their arms trailing |
| **Age and season** | A plant grows from a sprout in front of you, and opens, blooms, spores and closes through four seasons |
| **Water or air** | In water everything surges together and arms follow late; in air the push is one-sided and quicker |

Ground plants also remember where something walked: footsteps light up and fade behind you.

<p align="center"><img src="docs/media/live-glass.jpg" width="49%" alt="A glass-stemmed tree at night with light climbing its vessels and racing out through a web of roots"> <img src="docs/media/live-adrift.jpg" width="49%" alt="Live views: a floating island at dusk, a sky jelly under water, a creature of arms in every direction and a lung tree standing on stilts with its roots shown below ground"></p>

## Worlds

<p align="center"><img src="docs/media/worlds.jpg" alt="Six planets, six random species each: a second Earth under a blue sky, a red dwarf jungle under a red sky, a blue star meadow, a copper desert, a frosted ice moon and a lava world with embers at the feet of every plant"></p>

A planet is a few numbers: its type (earth, jungle, ocean, desert, ice, lava, rock, gas, cloud), temperature, gravity, the temperature of its star, the elements of its ground and its air. From those the planet decides:

- **Colour.** Plants show the colours their star does not feed them, from near black and plum under a red dwarf to silver and violet under a blue star. The ground adds pigments: copper greens, cobalt blues, chromium emeralds, manganese roses, iron rusts, sulphur yellows, carbon blacks. Six palettes per world keep everything on it related.
- **Who lives there.** Gas giants hold only floaters, oceans are mostly reef, deserts favour succulents and tumblers, lava worlds favour fungi and stranger things.
- **Shape and pace.** Low gravity grows tall and spindly, high gravity squat and drooping; cold worlds move slowly; dim worlds glow more.
- **Weather.** Frost on every upward face on ice worlds, dust on deserts, soot and embers on lava worlds, salt crusts, wet or mineral shine.

Planets can come from a game or a simulation. The format matches the planets of [Asteria](https://github.com/AdamJSturrock/asteria), which builds worlds from the periodic table.

## Forests by the million

<p align="center"><img src="docs/media/field.jpg" alt="A forest of one world's alien plants seen from 300 metres up, stands and clearings rolling away to a hazy horizon"></p>

A world's plants can cover the ground to the horizon. In a field, a plant is just a number: the graphics card works out from it where the plant stands, which species it is, how big, which way it faces, how old it is and where it is in its own rhythm, so millions of plants cost no memory and neighbours never breathe or pulse in step. Each frame the field finds the plants in view, draws near ones whole, further ones simpler, and far away merges 4, 16, 64 or 256 of them into one, so a forest seen from kilometres up still reads as stands and clearings. Plants that wander stay apart and always move.

Open the Studio's **Field** to walk through a world's forest or fly over it, or add one to your own scene with `plantField` ([docs/API.md](docs/API.md#fields)).

## Vines for your own scene

`climbOn(wall, { genome: { family: 'wallvine', seed: 7 }, hit })` plants a vine where you click. It creeps up walls, rocks, pillars and trunks, turns corners, crosses small gaps, hangs where the wall ends, and grows with `setAge`. Eight kinds are made to climb, and any other plant can. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/climb/): tap the ruin. Without three.js, in node or a worker, use `climb()` ([docs/API.md](docs/API.md)).

## Light enough for games

`grow(genome, { triangles: 20000 })` cuts a 270,000-triangle tree to 20,000 and keeps its shape, colour, glow and movement. `lighten(meshData, n)` does it to any grown plant, and `createPlant`, `createLOD`, the exporters and the Studio's Export 3D panel take the same limit.

## Card plants for games and phones

`createCards(genome)` turns a plant of 10,000 to 100,000 triangles into about 600: solid stems and textured cards that sway in the wind and glow at night. `createLOD(genome, { cards: true })` uses them at middle distance, and `exportGLB(plant, { cards: true })` writes an ordinary alpha-tested mesh. [Walk a forest of them](https://adamjsturrock.github.io/AstrobotanyJS/cards/).

## Forests in the distance

Far plants can become flat cards of two triangles, lit by your lights, casting shadows and still glowing at night: `bakeImpostor` with `createImpostorField`, or `createLOD(genome, { impostor: { renderer } })` to fade a plant into its card as it gets small. WebGPU and WebGL 2. [See a forest of them](https://adamjsturrock.github.io/AstrobotanyJS/impostors/).

## Plants that play

Species snap, hide, follow, lure, spit, light your path or raise an alarm, drawn from their own anatomy. Pick a head, fruit or pod and it comes off as its own mesh, with a name and a rarity, then grows back. `createPlay` runs the rules, also on a server, and `playLayer` draws them ([docs/API.md](docs/API.md)).

[Play the Night garden](https://adamjsturrock.github.io/AstrobotanyJS/play/): a tiny game for your phone. Walk with the thumb stick, pick what glows, and step back when something rears up.

## Describe a plant, breed it, hear it

`describe('a sad glowing willow that hates light')` finds and grows it, offline, and tells you why. Cross any two and their hidden traits, mutations and rarity show in the seedlings, with a family tree and saves small enough to send, that a server can check. Every species has a voice of its own, one scale per planet, silent until you ask. [Try the seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/).

## Earth twins

[Name any plant on Earth](https://adamjsturrock.github.io/AstrobotanyJS/twins/) and meet the version that lives on another world: its size, shape and flowers stay, the rest turns alien. `twinOf('English oak')` works too, once `loadTwins()` has run. See [docs/EARTH.md](docs/EARTH.md).

## Rocks and minerals

37 kinds of alien stone grow like plants do: geodes you can look into, bismuth stairs, canyon spires, floating lodestones, storms sealed in crystal. Try `createPlant({ family: 'stormstone' })`.

## Fruit you can cut open

24 alien fruits with real chambers inside: crystal halls, sleeping creatures, planets in a pod, a garden under a hanging sun. Seven ways to serve them, 20 insides, 13 skins and 11 kinds of flesh. [docs/LARDER.md](docs/LARDER.md) is the guide.

## Seeds

Every plant sets a seed: sixteen kinds, from glass wings to clockwork pods, each carrying a tiny likeness of its parent. Plant it, water it, and it grows back into exactly that plant. Seeds have short codes you can send to a friend: `readSeed('heartplexus.9n93.v8z1')`. [Open a tray](https://adamjsturrock.github.io/AstrobotanyJS/seeds/).

## Saw one through

Any plant, at any height and angle. Every species has its own wood inside: glowing rings, honeycomb, mazes, geodes, wells of light. Lay the top beside the stump, snap it, or let it regrow (`grow(genome, { saw: { share: 0.3, keep: 'both' } })`, or Saw in the Studio). Leaves, flowers and fruit can be kept between two heights, and `forestColliders` tells a game what a player touches among thousands of plants.

## Plants let things go

Spore smoke from under the caps, pollen from open flowers, embers from lava cracks, bubbles from kelp: `scene.add(createEffects(plants))`, one draw call. Most plants release nothing, so it matters when one does. For games, `createReleases()` runs the same puffs, clouds and landings on a server, with `dose(point)` for poison or healing. [See one of each](https://adamjsturrock.github.io/AstrobotanyJS/fx/), or turn on Effects under View in the Studio.

## In Spawn games

`npm run build:spawn` makes a mod for [Spawn](https://www.spawn.co): search every family, click the ground to plant it, and change its form, colours, seed, height and turn. Plants sway and glow, and trunks stop players. It has not been tried on Spawn itself yet: [docs/SPAWN.md](docs/SPAWN.md) has the steps. The menu is adapted from TreeGen by SamG-Coder (MIT).

## Use it

```sh
npm install three@0.187.0 github:AdamJSturrock/AstrobotanyJS
```

```js
import { createPlant, speciesOf, worldOf, PLANETS } from 'astrobotanyjs/three/index'

// One species from a seed
const plant = createPlant({ family: 'netwood', seed: 25 })
scene.add(plant)

// Or a species that belongs to a planet
const world = worldOf(PLANETS['Ice moon'])
scene.add(createPlant(speciesOf(world, 7)))
```

Plants move by themselves; there is nothing to update each frame. Use it with three.js's `WebGPURenderer`. It is not on npm yet, so this installs the latest code from GitHub; add `#` and a commit to stay on one version. Without a bundler, clone the repository and import `src/three/index.js`: [index.html](index.html) shows the import map.

Everything else is plain data and works without three.js, in node and in workers:

```js
import { grow, resolve, evolve, cross, vary } from 'astrobotanyjs'

const genome = resolve({ seed: 7 })         // small JSON: family, parts, palette, every dial
const mesh = grow(genome, { detail: 0.2 })  // typed arrays: positions, normals, colour, glow, motion
```

A few more things worth knowing:

- `detail` scales every part. Half of the 925 families stay under the first figure and nine in ten under the second:

  | `detail` | For | Triangles, half / nine in ten | Time to grow, half / nine in ten |
  | --- | --- | --- | --- |
  | 1 | Close-ups | 19,500 / 123,000 | 74 / 535 ms |
  | 0.5 | In a game | 11,400 / 53,000 | 37 / 290 ms |
  | 0.2 | Fields | 6,700 / 25,000 | 23 / 129 ms |

  Timed one plant after another on a server with two busy cores. Below 0.2 most plants hardly get simpler: for the far distance merge one with `simplify`, or let `plantField` do it.
- `world` holds the shared dials for every plant on screen: wind or current, glow, how much light travels, footsteps (`step(x, z)`), touch, age and season (`setSeason`), and a clock you can pause or speed up.
- `evolve` grows a new species that keeps the parts you choose, `vary` nudges the dials, `cross` breeds two species.
- `createField(genome, matrices)` plants many of one species in one draw call; `plantField` covers whole worlds, millions of plants with nothing stored per plant.

Every function and its options are in [docs/API.md](docs/API.md), with examples in [examples/](examples/); the Studio's keys and panels are in [docs/STUDIO.md](docs/STUDIO.md).

Working with an AI coding agent? Point it at [AGENTS.md](AGENTS.md): install, whole working examples and common mistakes, every snippet tested.

## How it works

```
seed ──► genome ──► skeleton ──► stem ──► covering ──► heads ──► roots ──► mesh
           │                                                            │
        planet                                               motion, light and life
     (colour, who, shape)                                     in the vertex shader
```

1. **Genome.** A small JSON object. Anything you leave out is drawn from the seed, so `{ seed: 7 }` is a whole species and the same seed always gives the same plant.
2. **Body.** A skeleton of limbs (vase, spire, tiers, weeping, umbrella, fan, thicket and family-specific forms) is clothed by a stem builder: tubes, ribs, cords, joints, scales, clear glass with lit vessels inside, or one melted, netted, porous body made from a distance field. Coverings, heads and roots follow, each from its own library. A family can replace any step with its own anatomy, and most do.
3. **Paint.** Colour comes from palettes mixed in OKLab, so ramps stay vivid. Markings, fine detail from one small tiling texture, a soft light that passes through thin tissue, pearl and gloss.
4. **Life.** Every vertex knows its pivot, its axis, how far it may sway, where it sits along its arm and its rhythm. One small set of functions turns those, plus time, into breathing, beating, swaying, travelling light, growth, seasons and wandering. The same functions run in node, for still pictures and exports, and on the GPU.

There are no textures to load and no models or animation clips. Half the families grow in under 75 ms at full detail, nine in ten in about half a second.

## Look at plants without a browser

```sh
git clone https://github.com/AdamJSturrock/AstrobotanyJS.git
cd AstrobotanyJS && npm install
node tools/sheet.mjs --family netwood --seeds 1-8 --out out/netwood.png      # eight species
node tools/sheet.mjs --family skybell --seed 3 --look night --times 0,1,2,3 --out out/move.png
node tools/check.mjs                                                         # every family: geometry, weight, speed
npm test
npm run dev                                                                  # the Studio on http://localhost:5190
```

`tools/sheet.mjs` draws plants on the CPU, with shadows, light through tissue and glow, so you can judge them anywhere.

## Add a family

A family is a way of life: which parts it may use, the range of each dial, its habitat and its temperament, and optionally its own anatomy. [docs/CONTRACTS.md](docs/CONTRACTS.md) describes the parts, the mesh brush and the rules that keep random results good.

## Contributing

Have an idea for a strange alien plant? Share it in a [plant idea issue](https://github.com/AdamJSturrock/AstrobotanyJS/issues/new?template=plant-idea.yml) — no code needed. If you want to build a new family yourself and open a pull request, [CONTRIBUTING.md](CONTRIBUTING.md) walks through the steps, links the [family rules](docs/CONTRACTS.md) and lists the checks to run before submitting. Bug reports are welcome too, and everyone taking part follows our [Code of Conduct](CODE_OF_CONDUCT.md).

The live site follows `main`: every push that passes the tests is published by itself.

## Thanks

The twins of Earth's trees start from [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree), a procedural tree library for three.js by SamG-Coder: its species recipes and the way it grows trunks, branches and leaves are the Earth side of every kin family, made alien here. See [docs/KIN.md](docs/KIN.md) for how, and [THIRD_PARTY.md](THIRD_PARTY.md) for its licence.

Heartcages, Surgespires, Lacecrowns, Ruffmasts and Mazevaults grow from [Onyro Tools](https://github.com/Onyro/onyro-tools) by Anthony Kyriazis (MIT). His beautiful reef creatures inspired a few of our others too. Thank you, Anthony!

## Licence

**Plants you make:** you can use the plants, pictures and files you make with AstrobotanyJS in free and commercial projects. Include the [MIT licence](LICENSE) with any plant files you pass on. Credit is optional, but a mention or a link to what you made is always welcome.

**Code:** [MIT](LICENSE). Keep the licence with any copy of the code. Parts derived from ProcThreeTree and Onyro Tools keep their own MIT notices in [THIRD_PARTY.md](THIRD_PARTY.md), so keep that file too.
