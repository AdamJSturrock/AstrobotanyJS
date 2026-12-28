# Feature tour

[← README](../README.md) · [All docs](README.md)

What AstrobotanyJS can do, one section each, with a link to try it and a link to the details.

<!-- A new feature: add a section here (what it does in two to five short sentences, how to try it, where the details are)
     and one row to the table in README.md that points at it. Practical advice for games goes in GAMES.md, options in API.md. -->

<p align="center"><img src="media/hero-day.jpg" alt="The same kind of row by day: a two-tiered parasol tree, a coral tree with anemone crowns, a giant puffball, striped anemones, pitcher plants, netted stinkhorns, an orchid, a glowing shrub, a hedgehog bush and glass fingers"></a></p>

## Why it exists

Games, films and toys set on other worlds usually fill them with recoloured Earth plants, or with a handful of alien plants modelled one at a time. Neither feels like a real ecosystem.

AstrobotanyJS has an alien answer to every group of Earth's plants, from palms and orchids to mosses and kelp, plus corals and fungi. Give it a planet and it grows that planet's plants with one coherent look. The [family list](FAMILIES.md) shows what there is.

## The Studio

<p align="center"><img src="media/studio.jpg" width="49%" alt="The Studio on a wide screen: plants to choose on the left, the plant in the middle, its planet on the right"> <img src="media/review.jpg" width="49%" alt="The Review wall: shelves of plants from a red dwarf jungle world"></p>

**[Open the Studio](https://adamjsturrock.github.io/AstrobotanyJS/)** in a current Chrome, Edge or Safari, on a computer or a phone.

- **Grow:** pick a family from the field guide, then press **Space** for a new species. Every part has a picture, every dial can be typed, held with its pin or re-rolled by group, and Undo goes back a hundred steps. Watch a plant grow from a sprout, step through its seasons, stand a person beside it for scale, or look at it as clay, as light alone or as a silhouette.
- **Field:** a world's plants as a forest, from walking among them to flying kilometres above, each plant in its own rhythm.
- **Review:** shelves of live plants drawn at the same size and in the same light, so you can compare dozens at once: one of every family, 96 of one family, variations of the plant you are editing, crosses, hybrids, or a whole planet's flora.
- **Worlds:** choose a planet and everything you grow comes from that world, under its own sky.
- **Export:** download the plant for Blender, Godot, Unity, Unreal Engine or three.js. See [Export](EXPORT.md).

It draws with WebGPU, or WebGL 2 where there is none. On a slower device it lowers sharpness, shadows and detail until it runs smoothly, and the badge under the plant's name says which detail you are looking at. It loads about 0.7 MB for its first plant, then fetches each family's code the first time you grow it.

Every key and panel: [The Studio](STUDIO.md).

## Earth twins

<p align="center"><img src="media/twins.jpg" alt="Alien twins of twenty Earth plants, from rhubarb to string of pearls, each with its Earth name"></p>

Name any plant on Earth and meet the version that lives on another world. Its size, shape and flowers stay, and the rest turns alien. It knows over 2,200 plants by common or botanical name, works out others from their relatives, and says when it is guessing.

```js
const { twinOf } = await loadTwins()
scene.add(createPlant(twinOf('English oak').genome))
```

[Try it](https://adamjsturrock.github.io/AstrobotanyJS/twins/). Details: [Twins](EARTH.md#twins-any-earth-plant-by-name) and the [API](API.md#twins-of-earth-plants).

## Deep time, bone and shells

<p align="center"><img src="media/deep-time.jpg" alt="Ten alien answers to prehistoric plants above ten plants of bone"></p>

28 families answer to Earth's lost plants, from the first forked stems to scale trees, giant fungus towers, amber forests and a family tree with its missing links. 23 more are made of living bone, horn, tooth and gristle: rib naves, jaw traps, whistle reeds.

<p align="center"><img src="media/shells.jpg" alt="25 kinds of alien sea shell, four of each"></p>

25 sea shells grow the way real ones do, along a spiral, with patterns laid down at the lip. `shellScatter` and `tideLine` make light ones for a beach.

<p align="center"><img src="media/shells-variety.jpg" alt="Fifteen kinds of shell, eight seeds of each, no two of a kind the same shape"></p>

Each kind grows in 6 to 8 ways: tall, squat, uncoiled, in pairs, in colonies, carrying young, sawn open or worn by the sea. The `habit` dial picks one, and `stuff` picks chalk, pearl, metal or glass.

## Rocks and minerals

<p align="center"><img src="media/rocks.jpg" alt="All 37 kinds of alien stone, one picture each"></p>

37 kinds of alien stone grow the way plants do: geodes you can look into, bismuth stairs, sunburst basalt, canyon spires, fossils, floating lodestones, a stone with a heartbeat and storms sealed in crystal.

```js
createPlant({ family: 'stormstone', seed: 101 })
```

Some shapes are adapted from ProcThreeTree (MIT). No world grows them by itself yet: ask for one by name.

<p align="center"><img src="media/stones-variety.jpg" alt="Twelve kinds of stone, eight seeds of each, every one a different shape, colour and material"></p>

Each of the 37 kinds grows in seven or eight habits: one great blade, a fan, a ball, a curtain, a wreck. `form` picks one: `grow({ family: 'swordspar', form: 'ball' })`. The seed also draws the crystal, from clear to smoky, metal or opal, and the rock it stands on.

<p align="center"><img src="media/gems.jpg" alt="Six stones close by: smoky quartz on lava rock, a geode, a silver spiral, blue blades, bismuth stairs and layered pillars"></p>

You can see into the crystals: veils, needles, bubbles and younger crystals inside, with the light bent at every facet. `createPlant(genome, { features: { gems: false } })` gives the plain look. Details: [Surfaces](SURFACES.md).

## Magic plants

<p align="center"><img src="media/magic.jpg" alt="Magic plants: a tree with a doorway to another world, a book tree, a potion vine, a staircase vine and more"></p>

25 families from folklore and fantasy, each with one rule you can see: a root that wakes when it is pulled, lanterns that open when nobody looks, a fern that burns and comes back. `createSpell(plant)` runs a plant's rule, and `createPortal` turns the doorway tree's arch into a live view of another place that you can walk through.

[Try it](https://adamjsturrock.github.io/AstrobotanyJS/magic/). Details: [API](API.md#magic-plants-and-portals).

## Spices, herbs and resins

<p align="center"><img src="media/spices.jpg" alt="Alien spice plants in a row, among them burning quills, a caged nutmeg and a pine holding a drop of amber"></p>

22 families answer to cinnamon, clove, nutmeg, star anise, sage, thyme, frankincense, amber, henna, indigo, aloe, hibiscus tea and more. Find them by their Earth name, or with `createPlant({ family: 'ambercradle', seed: 101 })`.

## Goo, jelly and other soft matter

<p align="center"><img src="media/goo.jpg" alt="Twelve soft plants: a jellyfish tree, a slime fountain, a tar plant, a honey tree, a cloud and more"></p>

Ten soft matters any plant can wear: goo, jelly, fur, slime, melted wax, froth, silk, liquid metal, smoke gauze and honey. Jelly wobbles when touched, and drips stretch and let go. 24 families are made of them, for reefs, swamps, skies, ice and lava.

```js
createPlant({ family: 'netwood', seed: 25, genes: { honey: 1 } })
```

Details: [Matter](MATTER.md).

## Alchemy

<p align="center"><img src="media/alchemy.jpg" alt="Alchemical plants: a still tree, a furnace trunk, a vine biting its tail, a peacock fan and more"></p>

22 alchemical families: a still that boils its own sap, a vine that climbs from lead to gold, a tree of seven metals, a gourd whose seeds fall upwards. The dial `work` sets how far each change has got.

## Alien elements

<p align="center"><img src="media/elements.jpg" alt="The alien periodic table: glowing elements in 16 columns"></p>

A periodic table of 128 invented elements in 16 families, with 32 exotic matters below it that are not made of atoms. `matterFrom` mixes them into new matter, and `infuse` puts any of it into a plant, a fruit or a stone. In the Studio: Look, then Element.

<p align="center"><img src="media/exotic-matter.jpg" alt="The 32 exotic matters, among them dark matter, a time crystal, solid light and a wormhole thread"></p>
 [Try it](https://adamjsturrock.github.io/AstrobotanyJS/elements/). Details: [API](API.md#elements).

## Leaves and litter

<p align="center"><img src="media/leaves.jpg" alt="A tree wearing leaves from the library, with its fallen leaves around it at night"></p>

300 leaves, most of them alien, and any plant with leaves can wear any of them: `leaf: 'moonstera'`. Litter is made from a plant's own leaves, with seamless textures to download. Leaves can also fold at night and curl when touched. [Open the book](https://adamjsturrock.github.io/AstrobotanyJS/leaves/). Details: [API](API.md#leaves).

## Fine surfaces

<p align="center"><img src="media/surfaces.jpg" alt="Alien plants wearing bark, scales and pitted skin with relief"></p>

24 alien surfaces with real bumps and hollows: bark with light in the cracks, lapped armour, velvet, frost feathers. `createPlant(genome, { surface: true })` picks the ones that suit the plant, and textured exports carry them. In the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/): Look, then Surface. Details: [Surfaces](SURFACES.md).

<p align="center"><img src="media/surfaces-night.jpg" alt="The same surfaces at night, with light moving under the skin"></p>

## Second editions

<p align="center"><img src="media/second-editions.jpg" alt="Thirty plants before and after they were drawn again"></p>

<p align="center"><img src="media/second-editions-2.jpg" alt="Abstract plants before and after: arcs that really strike, comets, foam, folded paper"></p>

<p align="center"><img src="media/neighbours.jpg" alt="Pairs of plants: each older one, a palm, a cactus, a poppy, a rose, beside the stranger plant that was first drawn on it"></p>

The 48 plainest plants have been drawn again, and the new drawing is what grows; add `edition: 1` to a genome to have the old one back. Another 170 new drawings were plants in their own right, and are families of their own now, beside the ones they were first drawn on: Lacebells, Marrowlaces, Sunloops, Skyhulls, Springnests, Seamlanterns, Bellbridges. Many of them really fold, carried through the fourth dimension and home again. Details: [API](API.md#second-editions).

## Life

<p align="center"><img src="media/moves.jpg" alt="Three plants at six moments: a glass coil winds, planet rings tip, lichen shelves lift in turn"></p>

152 families that stood still have a movement of their own, even with no wind: a swallow climbs a vine, a coil winds and lets go, rings lift one after another.

<p align="center"><img src="media/life.jpg" alt="Three strips: a tree growing from a sprout, the same tree through four seasons, and a plant beating and breathing under water"></p>

Trunks breathe, crowns beat like jellyfish, arms trail in the current, and light runs up the stems and out through the roots. The graphics card does all of it, so there is nothing to update each frame.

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

Ground plants also remember where something walked: footsteps light up and fade behind you.

<p align="center"><img src="media/live-glass.jpg" width="49%" alt="A glass-stemmed tree at night with light climbing its vessels and racing out through a web of roots"> <img src="media/live-adrift.jpg" width="49%" alt="Live views: a floating island at dusk, a sky jelly under water, a creature of arms in every direction and a lung tree standing on stilts with its roots shown below ground"></p>

Wind, glow, touch, age and season are set for all plants at once through `world`: see [The shared world](API.md#the-shared-world).

## Worlds

<p align="center"><img src="media/worlds.jpg" alt="Six planets, six random species each: a second Earth under a blue sky, a red dwarf jungle under a red sky, a blue star meadow, a copper desert, a frosted ice moon and a lava world with embers at the feet of every plant"></p>

<p align="center"><img src="media/world-shore.jpg" alt="The shore of world 16: white coral-like growth on dark ground, broken blue stones, iridescent caps and pink bells beside an amber lake"></p>

A planet is a few numbers: its type (earth, jungle, ocean, desert, ice, lava, rock, gas, cloud), temperature, gravity, the temperature of its star, the elements of its ground and its air. From those the planet decides:

- **Colour.** Plants show the colours their star does not feed them, from near black and plum under a red dwarf to silver and violet under a blue star. The ground adds pigments: copper greens, cobalt blues, chromium emeralds, manganese roses, iron rusts, sulphur yellows, carbon blacks. Six palettes per world keep everything on it related.
- **Who lives there.** Gas giants hold only floaters, oceans are mostly reef, deserts favour succulents and tumblers, lava worlds favour fungi and stranger things.
- **Shape and pace.** Low gravity grows tall and spindly, high gravity squat and drooping; cold worlds move slowly; dim worlds glow more.
- **Weather.** Frost on every upward face on ice worlds, dust on deserts, soot and embers on lava worlds, salt crusts, wet or mineral shine.

Planets can come from a game or a simulation. The format matches the planets of [Asteria](https://github.com/AdamJSturrock/asteria), which builds worlds from the periodic table.

[See the Ice moon in the Studio](https://adamjsturrock.github.io/AstrobotanyJS/#world=Ice%20moon). In code: [Planets](API.md#planets).

## Living ground

<p align="center"><img src="media/ground.jpg" alt="Red alien ground with real relief, roots and glowing trees"></p>

35 alien grounds grown from a planet's chemistry, as seamless textures and as a live material with real relief. Roots join your plants and carry light between them. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/ground/).

<p align="center"><img src="media/press.jpg" alt="Claw prints in spore dust, ash with fire under it, glowing mud, cracked clay, goo, moss, salt plates and snow on ice"></p>

And they give way under feet, each in its own manner. [Walk over twelve of them](https://adamjsturrock.github.io/AstrobotanyJS/press/). Details: [Press](PRESS.md).

<p align="center"><img src="media/grounds.jpg" alt="Six grounds: rim pools, crystal scree, chitin plates, oil mud, coral rubble and silk over moss"></p>

## Whole worlds

<p align="center"><img src="media/whole-worlds.jpg" alt="Ten worlds from ten numbers: touching moons over teal jellyfish trees, a dying star, a lava field, islands in the air"></p>

One number makes a planet you can walk: its star, sky, rivers, stone arches, weather and the forests that suit it. [Walk one](https://adamjsturrock.github.io/AstrobotanyJS/world/). Details: [Worlds](WORLDS.md).

## Four dimensions and more

<p align="center"><img src="media/dimensions.jpg" alt="28 plants born with four, five, six or eight dimensions"></p>

Turn any plant through a direction you cannot point in, or see only the slice of it that lies in our space. 28 families are born that way. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/dimensions/). Details: [Dimensions](DIMENSIONS.md).

<p align="center"><img src="media/fold.jpg" alt="Mirror roses, coral fans and root mandalas, four seeds of each, grown on shadows of 8 to 32 dimensions"></p>
<p align="center"><img src="media/fold-2.jpg" alt="Lanterns with a lit seed, nested trees, drifters, linkvines, mats, arches and sea stars, four seeds of each"></p>

Ten more kinds grow on the shadow of a body in 8 to 32 dimensions: one point, mirrored again and again. Every seed folds a body of its own, so no two share an outline. `foldShape({ seed, dims })` gives the bare shape as plain data. Look for Mirror roses and their kin in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/#family=forose&seed=3).

## Holograms

<p align="center"><img src="media/holograms.jpg" alt="The 24 hologram looks, from projection and x-ray to ink in water and royal gold"></p>

Any plant, stone or fruit as projected light, in 24 looks, with one call. [Visit the hall](https://adamjsturrock.github.io/AstrobotanyJS/holo/). Details: [Holograms](HOLOGRAMS.md).

## Hybrids

Cross two species, or splice two families into one body: the skeleton of one, the heads of the other. A grammar can also invent whole body plans from a seed. Any plant can be made partly of lava, frost, crystal, sheen, bubbles or wet.

Try it in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/). Details: [Pairing engines](PAIRING.md) and [Matter](MATTER.md).

## Fields

<p align="center"><img src="media/field.jpg" alt="A forest of one world's alien plants seen from 300 metres up, stands and clearings rolling away to a hazy horizon"></p>

A world's plants can cover the ground to the horizon. In a field a plant is just a number, and the graphics card works out the rest from it, so millions of plants cost no memory. Neighbours never breathe or pulse in step.

[Walk through one or fly over it](https://adamjsturrock.github.io/AstrobotanyJS/#field). Details: [Plants in games](GAMES.md#fields).

## Triangle limit

Say how many triangles a plant may have: `grow(genome, { triangles: 20000 })` cuts a 270,000-triangle tree to 20,000 and keeps its shape, colour, glow and movement. The Studio's Export 3D panel takes the same limit.

Details: [Plants in games](GAMES.md#set-a-triangle-limit).

## Card plants

<p align="center"><img src="media/cards.jpg" alt="Four plants in full and as 600-triangle cards, hard to tell apart"></p>

`createCards(genome)` turns a plant of 10,000 to 100,000 triangles into about 600: solid stems and textured cards that sway in the wind and glow at night. They suit phones and the middle distance.

[Walk a forest of them](https://adamjsturrock.github.io/AstrobotanyJS/cards/). Details: [Plants in games](GAMES.md#card-plants).

## Impostors

A far plant can become one flat picture of two triangles. It is lit by your lights, casts a shadow and still glows at night.

[See a forest of them](https://adamjsturrock.github.io/AstrobotanyJS/impostors/). Details: [Plants in games](GAMES.md#impostors).

## Groves

`createGrove` draws many full-detail copies of a few plants, for woods seen from inside. On WebGPU it can use three.js's own meshlets, which draw only the pieces you can see.

[Compare both ways on your device](https://adamjsturrock.github.io/AstrobotanyJS/grove/). Details: [Grove](API.md#grove).

## Vines

`climbOn` plants a vine where you click. It creeps up walls, rocks, pillars and trunks, turns corners, crosses small gaps, hangs where the wall ends, and grows with `setAge`. Eight kinds are made to climb, and any other plant can.

```js
const vine = climbOn(wall, { genome: { family: 'wallvine', seed: 7 }, hit })   // hit: what a Raycaster returned
```

[Try it](https://adamjsturrock.github.io/AstrobotanyJS/climb/): tap the ruin. Without three.js, in node or a worker, use `climb()`. Details: [Climbing](API.md#climbing).

## Play

<p align="center"><img src="media/night-garden.jpg" alt="Six moments of the night garden game, by night and by day"></p>

Species snap, hide, follow, lure, spit, light your path or raise an alarm, depending on their own anatomy. Pick a head, fruit or pod and it comes off as its own mesh, with a name and a rarity, then grows back.

[Play the Night garden](https://adamjsturrock.github.io/AstrobotanyJS/play/): a tiny game for your phone. Walk with the thumb stick, pick what glows, and step back when something rears up. Details: [Plants in games](GAMES.md#plants-that-play).

## Effects

<p align="center"><img src="media/effects.jpg" alt="Fifteen plants letting go of spores, seeds, smoke, sparks and bubbles"></p>

Spore smoke from under the caps, pollen from open flowers, embers from lava cracks, bubbles from kelp: `scene.add(createEffects(plants))`, in one draw call. Most plants release nothing, so it matters when one does.

[See one of each](https://adamjsturrock.github.io/AstrobotanyJS/fx/), or turn on Effects under View in the Studio. Details: [Plants in games](GAMES.md#effects).

## Bleeding

<p align="center"><img src="media/bleeding.jpg" alt="A wounded alien plant bleeding along its skin and dripping into a puddle"></p>

Cut a plant and it bleeds what its species would: sap that sets into gems, honey on a string, liquid metal, living lava, light that climbs. There are 16 liquids, each with its own way of running, dripping and landing. Wounds clot and leave scars.

[Try it](https://adamjsturrock.github.io/AstrobotanyJS/bleed/). Details: [API](API.md#bleeding).

## Pith & Fury

<p align="center"><img src="media/pith-and-fury.jpg" alt="Alien fruit cut in the air, their insides showing"></p>

A one-finger arcade game. Old Sternuta sneezes alien fruit, you cut it exactly where you swiped, and what lives inside gets out. Guests from every plant come apart as [the slow knife](KNIFE.md) knows them: honey draws threads, meringue snaps, jelly shivers. [Play it](https://adamjsturrock.github.io/AstrobotanyJS/ninja/).

## Burn, freeze, infect

<p align="center"><img src="media/afflict.jpg" alt="Four plants over time: burning, freezing, a fungal bloom and a crystal blight"></p>

Fire climbs the real branches and leaves char that glows in its cracks. Ice creeps, stiffens the sway and can shatter. Six infections grow their own strange things. All of them spread to neighbours, can be cured, and can be baked into an exported file. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/afflict/).

## Colliders

`forestColliders` tells a game which trunks and limbs a player touches among thousands of plants. The Studio's **Colliders** button shows the shapes on one plant.

Details: [Plants in games](GAMES.md#colliders).

## Plants from words

`describe('a sad glowing willow that hates light')` finds a plant that fits, and tells you why. It works offline, with no AI service.

Try it in the [seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/) or the Studio. Details: [Plants from words](API.md#plants-from-words).

## Breeding

Cross any two plants. Their hidden traits, mutations and rarity show in the seedlings, with a family tree. Saves are small enough to send, and a server can check them.

[Try the seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/). Details: [Breeding](API.md#breeding).

## Voices

Every species has a voice of its own, and all plants of one planet share a scale. Nothing makes a sound until you ask.

Hear them in the [seed room](https://adamjsturrock.github.io/AstrobotanyJS/breed/). Details: [Voices](API.md#voices).

## Fruit on every plant

<p align="center"><img src="media/vegetables.jpg" alt="16 alien vegetables, whole and cut open"></p>

Every plant bears something of its own: fruit, nuts, pods, cones, spores or eggs. Pick it, cut it open along any line and take out its real seed. There are 16 alien vegetables too. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/slice/). Details: [Harvest](HARVEST.md).

## Fruit to cut open

<p align="center"><img src="media/fruit.jpg" alt="All 24 alien fruits, cut open"></p>

24 alien fruits, each with real space inside: crystal halls, sleeping creatures, planets in a pod, a garden under a hanging sun. There are seven ways to serve them, 20 insides, 13 skins and 11 kinds of flesh.

```js
createPlant({ family: 'vaultpear', seed: 101 })
```

`sliceFruit(genome, { cuts })` grows any piece for any cut, for games where the player holds the knife. Details: [The larder](LARDER.md).

## The alien gorge

<p align="center"><img src="media/gorge.jpg" alt="A canyon of orange moss with a waterfall, eye stalks, a black hole in bloom and caged organs beside a teal river"></p>

A canyon from a seed: joints and arches in the rock, moss in thousands of tufts, one wind through everything, and 14 to 20 kinds of plant that notice you. [Walk in](https://adamjsturrock.github.io/AstrobotanyJS/gorge/). Details: [Gorge](GORGE.md).

<p align="center"><img src="media/reef.jpg" alt="An alien reef: crusted pink rock, polyps, glass flowers and a stone arch under shafts of light"></p>

Below the water it is a reef: living crusts on the rock, polyps and turf thickest where you swim, about 22 kinds of our own plants, light shafts and bubbles. [Dive in](https://adamjsturrock.github.io/AstrobotanyJS/gorge/?place=reef).

<p align="center"><img src="media/dive.jpg" alt="Four views of the reef below the river: pale tube corals, an amber jelly, a purple coral on a pillar, and a giant clam holding an eye"></p>

The river has a reef of its own below it. Tap **Dive** in the [gorge](https://adamjsturrock.github.io/AstrobotanyJS/gorge/), or let the flight take you through the surface; **Come up** brings you back.

## Plants that grow food

<p align="center"><img src="media/food-plants.jpg" alt="Families of plants that grow noodles, candyfloss, eggs, bread, cheese, dumplings and ice cream"></p>

24 families that are food as they stand, four ways of growing each. Cut one and it has the inside it should: yolk, crumb, caves, filling. Details: [Food plants](FOOD-PLANTS.md).

## Kitchen

<p align="center"><img src="media/kitchen.jpg" alt="Alien meals: noodles coiled in a bowl, eggs that look back, jelly, a moon in a sugar cage, pancakes, dumplings"></p>

Every number is a meal: 30 kinds, from noodles and sushi to a comb of seven rooms and a boat over ice, each made of real fruit, seeds and leaves of our plants, with a name, a line on the menu and a vessel that is sometimes alive. Tap a part to see which plant gave it, choose a course and a cuisine, share a link that never changes, or save the dish with its plate as a GLB. [Eat something](https://adamjsturrock.github.io/AstrobotanyJS/kitchen/). Details: [Kitchen](KITCHEN.md) and [Vessels](VESSELS.md).

## Pantry

<p align="center"><img src="media/pantry.jpg" alt="The pantry on a phone: a vegetable whole, cut open, its plant, and the shelves to browse"></p>

One list of everything a plant gives: fruit, vegetables, seeds, eggs, herbs, spices and more. Start from any of them and get to its plant, or from a plant to all it gives. `itemsOf(genome)`, `plantOf(item)`, `itemsWhere({ kind: 'spice', taste: 'sour' })` and `growItem(item)` share one model, so the fruit on the plant is the fruit you cut. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/pantry/).

## Satisfying cuts

<p align="center"><img src="media/cuts.jpg" alt="Six materials under a glass knife: curling soap, honeycomb with strings, layered glass over a molten core, jelly, kinetic sand, chocolate over a liquid"></p>

<p align="center"><img src="media/knife-things.jpg" alt="Alien foods under a glass knife: caviar, aspic, honey on strings, sherbet that breaks, an egg with a gold middle"></p>

Draw a knife slowly through six alien materials. Each answers in its own way: it curls, strings, chimes, wobbles, crumbles or pours. Or lay down anything that grows in the pantry: it is cut in its own shape, with its own inside, in one of 32 ways, and you can cook with it after. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/cut/). Details: [The slow knife](KNIFE.md).

## Seeds

<p align="center"><img src="media/seed-to-plant.jpg" alt="Plants growing from seed to adult, each in one unbroken growth"></p>

<p align="center"><img src="media/seeds.jpg" alt="48 alien seeds: shells, pods, wings, lanterns and spiked balls"></p>

Every plant sets a seed: sixteen kinds, from glass wings to clockwork pods, each carrying a tiny likeness of its parent. Plant it, water it, and the shoot that comes out is that very plant, folded small, growing part by part to full size. Seeds have short codes you can send to a friend: `readSeed('heartplexus.9n93.v8z1')`.

[Open a tray](https://adamjsturrock.github.io/AstrobotanyJS/seeds/). Details: [Seeds](API.md#seeds).

## Sawing

<p align="center"><img src="media/saw.jpg" alt="Eight sawn plants, each showing its own alien wood"></p>

Saw through any plant, at any height and angle. Every species has its own wood inside: glowing rings, honeycomb, mazes, geodes, wells of light. Lay the top beside the stump, snap it, or let it regrow.

```js
grow(genome, { saw: { share: 0.3, keep: 'both' } })
```

You can also keep leaves, flowers and fruit only between two heights. Try **Saw** in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/). Details: [Sawing](API.md#sawing).

## Export

Every family can be downloaded for other tools, with bones or baked movement. Details: [Export](EXPORT.md).

## Spawn mod

`npm run build:spawn` makes a mod for [Spawn](https://www.spawn.co): search every family, click the ground to plant it, and change its form, colours, seed, height and turn. Plants sway and glow, and trunks stop players.

**It has not been tried on Spawn itself yet.** The steps, and what is not known: [Spawn](SPAWN.md). The menu is adapted from TreeGen by SamG-Coder (MIT).
