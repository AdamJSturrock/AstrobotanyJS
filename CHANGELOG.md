# Changes

Before 1.0 the API may still change between minor versions (0.1 to 0.2). The same genome keeps growing the same plant within a version; when a fix has to change a plant, it is listed here.

## 0.1.0

The first release.

### What it has

- **Pantry**: a picture of a thing from all 1,367 plants, search that answers at once, and links from a thing to the dishes it goes into and from a dish to its ingredients and their plants. The first plant now needs less to download.
- **The alien reef**: `/gorge/?place=reef`, with living crusts, dense polyps and about 22 kinds of library plant a seed.
- **Ground that gives way**: all 35 alien grounds feel what stands on them. Ash opens on fire, mud lights up, plates crack and tip, slime closes over, moss springs back. Draw a finger over twelve of them at `/press/`, or give `groundMaterial` a `press`. The solver grew out of GroundsJS by Max Liebscher.
- **Dive under the river**: below the gorge lies a reef of the same seed and colours. Tap Dive, or fly through the surface at a pool, and come up again where you like.
- **Fly through the gorge and the reef**: a flight that finds its own way under the arches; touch to take over and fly where you like, or walk. Try `/gorge/`.
- **Your slices, your thickness**: slide the thing under the blade, see all the slices stand together at the end, and cook with the very slices you cut.
- **Pith & Fury cuts food as it is**: honey strings, sherbet snaps in the air, jelly shivers, each with its own inside and sound.
- **The slow knife cuts real things**: anything of the pantry lies on the board in its own shape and is cut with its own inside. 21 foods and 11 other feels; honey strings, sherbet breaks, crystals ring. Try `/cut/`.
- **A gorge and a reef that phones can carry**: detail follows distance, moss is laid in handfuls, and what the rock hides is not drawn. The page fetches only the plants it needs.
- **Plants that stood still now move**: 143 families have a movement of their own in calm air: a swallow climbs a vine, a glass coil winds and lets go, rings lift one after another. Shading follows the movement, and far copies move too.
- **Sharper worlds**: on a phone that keeps up, the picture climbs to the full pixels of the screen. Trees keep their real skin further away, stones are real broken rock, lakes lie level to their banks, and glass plants no longer vanish in front of water.
- **A governor for frame rate**: `createGovernor` watches real frame times and steps the picture down, and carefully up again. The worlds, the gorge and the reef use it; add `?stats` to see it work.
- **Ground underfoot in the worlds**: up to five real ground textures near you, blended by slope and damp, plants and stones in clusters, and shade where things meet the ground.
- **Worlds that are never Earth**: each keeps at most one sign of home, holds something impossible in its first view, and casts only the strangest plants near you. A link to a seed made before now opens a different-looking world.
- **Plants that grow food**: 24 new families, from noodle vines to living honeycomb, with seventeen new insides. A gene `keeps` holds a plant's fruit open in every season.
- **Stones**: brighter bismuth, phantoms you can see inside a crystal, cleaner faces, splinters round broken rock.
- **The alien gorge**: a canyon you can walk, thick with moss and with plants that look back, lean and light up as you come near. Its moss, gusts of wind and light work in any scene. Built with ideas from Ravine (MIT). Try `/gorge/`.
- **The kitchen**: 30 kinds of alien meal from a seed, made of what the plants bear, on 28 kinds of living plate and bowl. Pick a course and one of six cuisines, share a link that keeps its ingredients, or save the dish as a GLB. Try `/kitchen/`.
- **Better stones**: 17 weaker shapes drawn again, geodes lined with real crystals, and no more straight cuts across the host rock. Rocks change shape a little.
- **8 to 32 dimensions**: `foldShape({ seed, dims })` mirrors one point through up to 32 dimensions and keeps the shadow. Ten families grow on such shadows, from mirror roses to nested trees, chain vines and arches. `/dimensions/` has a button, 8 to 32, that invents another.
- **Crystals you can see into**: veils, needles and younger crystals inside, light bent at every facet, broken host rock and real metal. `features: { gems: false }` gives the plain look. Small crystals sit in new places.
- **Holograms off again**: a plant with a fine surface, a crystal or a plant in four dimensions gets its own look back, not the plain one.
- **Updates no longer break an open Studio**: what a page opened earlier still needs stays on the site for eight more publishes.
- **Typing on a phone**: an open keyboard no longer makes the Studio think the phone was turned on its side, which closed the panel.
- **One pantry**: every fruit, vegetable, seed, egg, herb and spice is an item that knows its plant, more than 3,000 of them. `itemsOf`, `plantOf`, `itemsWhere`, `randomItem`, `growItem`.
- **Pith & Fury**: guests from any plant turn up in every run.
- **Fine surfaces**: 24 skins with relief and inner light for any plant, off unless asked for. In the Studio under Look, Surface.
- **170 new plants, and 162 old ones back as they were**: new drawings that had taken the place of older plants are families of their own now. Nothing is replaced any more. A saved plant keeps its look and its cut; its voice and small traits may differ.
- **Second editions**: the 147 plainest plants drawn again. These 147 names now grow a different plant from the same seed; `edition: 1` grows the old one.
- **Stones in many shapes**: each of the 37 kinds has seven or eight habits, 15 crystal materials and 28 mineral palettes. Seeds other than 101 now grow a different stone.
- **Tests in half the time**: the same suite on more machines at once.
- **Effects on WebGPU**: a layer made before its plants no longer stops the page.
- **Shells in many shapes**: 6 to 8 ways to grow for each of the 25 kinds. Three kinds (Angelwings, Knotshells, Pagodashells) were redrawn.
- **Element and leaf panels in the Studio**: put any element into a plant and take it out again, or dress it in any of the 300 leaves.
- **Whole worlds**: one number makes a planet you can walk, with terrain, water, sky, weather and an ecosystem. Try `/world/`.
- **A new Studio**: on a phone, five tabs within reach of a thumb and the plant always in sight. One search finds plants, planets, skies and every dial.
- **Holograms**: 24 looks for anything the library draws. Try `/holo/`.
- **Four dimensions**: turn or slice any plant through the fourth dimension, and 28 families born with four, five, six or eight. Try `/dimensions/`.
- **Large fields in WebGL 2**: more than about 1,000 copies of a plant (256 on some phones) no longer ask for more vertex attributes than WebGL 2 allows.
- **Seeds become their plants**: the first shoot is already the real plant, folded small, and it uncoils, opens and colours in one growth. Nothing is swapped at the end.
- **Deep time and bone**: 28 alien answers to Earth's lost plants, and 23 plants of living bone, horn and gristle.
- **Shells**: 25 sea shells with lit mouths and patterns that grow along the lip.
- **More than 1,000 families.** New today on top of the rest: goo and jelly (24), alchemy (22), alien vegetables (16) specimens of alien elements (25), deep time (28), bone (23) and shells (25).
- **Soft matter**: ten dials any plant can wear, from goo and jelly to liquid metal and honey.
- **Alien elements**: a periodic table of 128 with 32 exotic matters, mixes of any of them, and `infuse()` to put them into a plant. Try `/elements/`.
- **Leaves**: 300 of them for any leafy plant, and leaf litter made from a plant's own leaves. Try `/leaves/`.
- **Living ground**: 35 alien grounds and root networks that carry light between plants. Try `/ground/`.
- **Harvest**: every plant bears something of its own that can be picked, cut open and planted. Try `/slice/`.
- **Burn, freeze, infect**: it spreads along the branches and to neighbours, and can be cured. Try `/afflict/`.
- **Engine plugins**: Godot and Blender, run and tested; Unity and Unreal, written but not yet run in their editors. See [docs/ENGINES.md](docs/ENGINES.md).
- **Switches and exports**: The features can be turned on or off by name, for a plant, a field or a file. GLB and FBX now carry Grow, Open and Touch clips, and [docs/EXPORTS.md](docs/EXPORTS.md) shows what every format can hold, checked by a test.
- **Magic plants and portals**: 25 folklore and fantasy families, each with one rule you can see, and `createPortal`, which turns a tree's arch into a live view of another place that you can walk through. Try `/magic/`.
- **Bleeding**: cut a plant and it bleeds one of 16 liquids, with trickles, drips, puddles, clots and scars. Try `/bleed/`.
- **42 planets and 199 biomes**: 31 new planets from real or possible physics, named places on every planet, and a plain reason why its plants look the way they do. The first 11 are unchanged.
- **Spices, herbs and resins**: 22 families, from cinnamon that peels into burning quills to a pine holding a drop of amber.
- **Pith & Fury**: a one-finger game of slicing alien fruit, at `/ninja/`.
- **The larder**: 24 alien fruits you can cut open, with real chambers inside: crystal halls, sleeping creatures, planets in a pod, a garden under a hanging sun. Seven ways to serve them, 20 insides, 13 skins and 11 kinds of flesh. `sliceFruit(genome, { cuts })` grows any piece for any cut, for games where the player holds the knife.
- **Earth twins**: name any plant on Earth and meet its alien twin, by common or botanical name: `twinOf('English oak')`, `twinOf('Quercus robur')`. It knows over 2,200 plants, works out the rest from genus, common name or spelling, and says when it is guessing. Try it at `/twins/`. Twenty new families fill the gaps, among them yews, larches, cycads, horsetails, monstera, sugar cane, water platters and truffles. The table of Earth plants comes from ProcThreeTree (MIT).
- **Rocks and minerals**: 37 new families you can grow like plants, among them phantom quartz, geodes you can look into, bismuth stairs, sunburst basalt, canyon spires, fossils, floating lodestones, a stone with a heartbeat and storms sealed in crystal. Try `createPlant({ family: 'stormstone' })`. Some shapes are adapted from ProcThreeTree (MIT).
- **844 families** of alien plants, each with endless species: trees, corals, flowers, grasses, mushrooms, climbers, carnivores, fruit, vegetables, things that float and things that are half animal. A species is a small JSON genome, and anything left out of it is drawn from the seed.
- **New species from old ones**: `evolve` keeps the parts you choose, `vary` nudges the dials, `cross` breeds two. Hybrids spliced from two families, plants from a body-plan grammar, and species grown from a name.
- **Planets**: eleven named worlds, random ones, or your own numbers. The star, ground, gravity and air decide a world's colours, who lives there, and their shape and pace.
- **Life on the graphics card**: breathing, beating, swaying, travelling light, touch, footsteps, growing from a sprout, ageing, death and four seasons, with nothing to update each frame. The same laws run in node.
- **In three.js** (0.187, `WebGPURenderer`, on WebGPU or WebGL 2): single plants, instanced copies, detail levels, planted ground, and on WebGPU fields of millions of plants with nothing stored for each.
- **Downloads**: GLB and glTF with bones or morph targets, FBX, OBJ, USDZ, PLY, STL, sets of detail levels, and kits for Blender, Godot, Unity, Unreal Engine and three.js. In the browser or in node.
- **Finding a family by its cousin on Earth**: `searchEarth`, `familiesFor`, `tagsOf`.
- **The [Studio](https://adamjsturrock.github.io/AstrobotanyJS/)**, for growing, changing, comparing and downloading plants in the browser, on a computer or a phone.

### New in the last days before release

- **Faster growing.** The slowest searches do far less work for the same answer: every family came out byte for byte the same at four levels of detail. Half the families now grow in under 75 ms at full detail and nine in ten in about half a second, measured on a server with two busy cores.
- **Auto detail in the Studio.** It measures the device, then lowers sharpness, shadows and detail until it runs smoothly, and a badge says which detail is on show. A quick draft stands in while a slow plant grows, the next species is grown ahead, and Far shows the true far copy.
- **A [gallery](https://adamjsturrock.github.io/AstrobotanyJS/gallery/)**: every family and every part in pictures, each linked to its plant in the Studio.
- **Groves** (`createGrove`): many copies of a few plants through three.js's own meshlet pipeline, drawn as instanced copies where a device cannot, with a page (`/grove/`) that measures both ways on yours.
- **A lighter first visit.** The Studio fetches about 700 KB before its first plant instead of 3.6 MB, and the rest of the families' code when a plant needs it.
- **Better skeletons.** Trees, bushes and corals get bones along their real branches instead of one chain up the middle, and the Wind clip in downloads follows the live plant more closely.
- **Five families from [Onyro Tools](https://github.com/Onyro/onyro-tools)** by Anthony Kyriazis (MIT): Heartcages, Surgespires, Lacecrowns, Ruffmasts and Mazevaults. They grow when asked for by name, so seeds and worlds made before them keep their plants.
- **Vines for your own scene** (`climbOn`, `climb`), with a page to try them on (`/climb/`).
- **Flat cards for distant plants** (`bakeImpostor`, `createImpostorField`, and an `impostor` level for `createLOD` and `plantField`), with a page (`/impostors/`).
- **A limit on triangles** (`grow(genome, { triangles })`, `lighten`, and in the exporters and the Studio's Export 3D panel): a heavy tree at a tenth of its weight, still the same tree.
- **Plants that play** (`createPlay`, `traitsOf`, `harvestOf`, `playLayer`): they react to players, and can be picked, chopped and regrown. With a small game, the Night garden (`/play/`).
- **Plants from words** (`describe`, and a box in the Studio), **breeding** (`createLineage`, `rarityOf`) and **voices** (`voiceOf`, `createChorus`), with a page (`/breed/`).
- **Seeds** (`seedOf`, `growSeed`, `seedCode`, `createGermination`) for every family, with a page (`/seeds/`). The first shoot out of the shell is already the real plant: it uncoils, opens and colours in one growth, with no cut and no fade. `germinate(seed, t)` gives any moment of it as a mesh.
- **Sawn plants** with alien wood inside (`grow(genome, { saw })`, `sawPlant`), splintered branches on dead ones, leaves by height, and colliders for forests (`forestColliders`).
- **Card plants** (`createCards`, `cardPlant`, a `cards` level in `createLOD`, `cards` in GLB and LOD bundles): about 600 triangles, with a page (`/cards/`).
- **Effects** (`createEffects`, `createReleases`): spores, pollen, seeds, embers, bubbles, arcs and more, each from the part of the plant that makes it, with a page (`/fx/`) and a switch in the Studio.
- **A mod for [Spawn](https://www.spawn.co)** (`npm run build:spawn`), not yet tried on Spawn itself. See [docs/SPAWN.md](docs/SPAWN.md).
- **A guide for AI agents**, [AGENTS.md](AGENTS.md), and `llms.txt` on the site.
- **Tests on GitHub** for every push and pull request, on Node 22 and 24.

### Fixed

- **Textured downloads were about fifteen times too big**: every GLB and glTF also carried its pictures as text. The files look the same and load faster.
- Some spruces and lattice-barked birches lost parts to broken points, and those spruces could not be exported with bones. **The missing parts are back, so these plants look different now.**
- The Studio shows the pictures of its parts again.
- `astrobotanyjs/core` is gone: it pointed at a file that never existed. `astrobotanyjs` is the entry without three.js.
- The fine veins of X-ray skin cost every plant three extra texture reads for each pixel, even with X-ray off. Now only X-ray plants pay for them, and every pixel looks as it did.

### Known gaps

- Some mixes of dials leave small loose pieces, and so do some young plants and plants in a season. Seven tests report this without failing.
- `three` 0.187.0 is the version this is tested with. The package accepts 0.180 and later, but older ones are untested.
