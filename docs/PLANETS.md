# Planets and their places

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/planets.jpg" alt="The 31 new planets, each with its own light, sky and plants"></p>

A planet decides what its plants look like; its biomes decide which of them you meet where. There are 42 named planets with 199 places between them. All of this is plain JSON and needs no three.js.

```js
import { biomeAt, biomesOf, createPlant, PLANETS, sceneOf, speciesIn, speciesOf } from 'astrobotanyjs'
createPlant(speciesOf(PLANETS['Tar moon'], 7))                       // any species of a world, as before
const here = biomeAt('Tar moon', { height: 0.02, slope: 0.1, shore: 1 })   // the tar shore
createPlant(speciesIn('Tar moon', here, 7))                         // one that lives there
createPlant(speciesIn('Tar moon', 'leg-forest', 3, { layer: 'tall' }))
sceneOf('Tar moon').why                                             // why its plants are black and all leg
```

## A place

`biomesOf(planet)` gives 4 to 6 of these. `planet` is a name, a planet or `worldOf(planet)`.

| Field | What it is |
| --- | --- |
| `id`, `name`, `about` | `tar-shore`, "Tar shore", one sentence |
| `where` | `{ height, moisture, temperature, slope, shore }`, each `[from, to]`. An axis left out does not matter there |
| `ground` | `{ flat, slope, low, patch }`: kinds of ground by name |
| `liquid` | `{ id, name, color, deep, level, ... }` or `null`. `level`: how much of the place lies under it, 0..1 |
| `sky` | `{ tint, haze, dark }`: the colour of its air, how thick, how dark |
| `layers` | `tall`, `middle`, `low`, `ground`: `{ name, height: [from, to] m, share, families: { id: share } }` |
| `families`, `stones`, `density` | everything together by share, its rocks (habitat `stone`), how crowded it is (1 is usual) |
| `landmark` | `{ name, about, family }`: the one thing you would walk to |

`height` is 0 at the liquid's level (or the lowest ground), 1 at the highest top and below 0 under the liquid. `moisture` and `temperature` run 0..1 within that planet: on a world that always shows its star the same face, 1 is the day side. `slope` is rise over run. `shore` is metres to the liquid, below 0 inside it.

- `biomeAt(planet, place)` always gives one, whatever you leave out. `biomeMix(planet, place, 3)` gives `[{ biome, share }]` adding up to 1, for soft borders.
- `speciesIn(planet, biome | id, seed, { layer })` gives a genome at the right height. `layer` may also be `'stone'` or `'landmark'`.
- `sceneOf(planet)` gives `{ about, why, star, sky, liquid, colours, weather, day, land, chemistry, rock, temperature, gravity, pressure, air }` to draw a sky or write a sign. `star.color` is `null` where there is no star; `day` is 0 where the sun never moves; `sky.special` names what hangs there (`ring`, `blackhole`, `giant`, `pulsar`, `shards`...).
- A planet without a name (`randomPlanet(seed)`, or your own) borrows the places of the named one it is most like, in its own colours.

## A planet of your own with its own look

Numbers alone give a planet its colours, as they always did. Add a `look` and it wears the ones you choose instead:

```js
const mine = { seed: 900, surface: 'desert', temperature: 310, gravity: 0.6, starTemperature: 5000, look: {
  body: '#2f6f5a', body2: '#7a2f6f', wood: '#2a1a20', accent: '#ffb03a', accent2: '#e8f6ff', glow: '#7dffdc', glow2: '#ffb59c',   // leaves, stems, flowers, light
  sky: '#c9a27a', low: '#6a4a3a', ground: '#8a6a4a', lives: { dryland: 3, sky: 1 }, cast: 'quiver ribcolumn beadweed',          // who lives there
  light: { color: '#ffe0b8', power: 1 }, matter: { crystal: 0.3 }, finish: { salt: 0.4 } } }                                       // optional
```

The first eleven planets have no `look`, and neither has any planet made from a seed, so their plants are exactly what they always were.

## The planets

### Gentle worlds

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Second Earth**<br>Our own numbers, someone else's garden. | 5,772 K; day 24 h | 15 °C, 1 g, as its type | Water | A yellow sun gives most of its light as green and yellow, too much to use at once, so leaves throw the green back, as ours do. | Lantern wood, Long meadow, Mirror shore, Stone garden, Root cave |
| **Red dwarf jungle**<br>A steaming forest under a small red sun that fills a tenth of the sky. | 3,100 K; no days | 26 °C, 1.3 g, as its type | Water | Red light is weak, so leaves keep all of it and look wine-dark. Heavy gravity keeps trunks short and thick. | Steam canopy, Ember clearing, Black bayou, Hanging cliffs, Understar grotto |
| **Blue star meadow**<br>Cool grassland under a fierce white-blue star. | 9,800 K; day 31 h | 6 °C, 0.75 g, as its type | Water | Blue light carries more than a leaf can bear, so leaves throw blue and violet back. Low gravity lets stems run long and thin. | Violet prairie, Thin wood, Floating meadow, Cobalt screes |
| **Ocean world**<br>No land at all but the reefs. | 6,400 K; day 22 h | 19 °C, 1.1 g, as its type | Water | Water holds everything up, so nothing needs wood. Shapes are fans, tubes and veils, spread to catch what the current brings. | Sun reef, Kelp cathedral, Glow deeps, Tide gardens, Atoll crowns |
| **Low-gravity moss moon**<br>A small green-grey moon where moss grows taller than you. | 4,100 K; day 110 h | -11 °C, 0.18 g, as its type | Frozen pools | With a sixth of our weight to carry, even moss can stand up tall. There is no wind to knock it down. | Moss towers, Crater garden, Nickel rims, Lava-tube glades |

### Harsh worlds

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Copper desert**<br>Red sand over green ore. | 4,800 K; day 40 h | 45 °C, 0.9 g, as its type | none | Plants lock the poison copper away in their skins, and copper salts are green and turquoise. Swollen stems hold the year's one rain. | Verdigris dunes, Column forest, Ore canyon, Hidden spring, Night garden |
| **Ice moon**<br>A frozen crust over a warm sea. | 5,200 K; day 85 h | -59 °C, 0.35 g, as its type | Ice | In the cold a pale leaf loses less heat, and sugar in the sap keeps it from freezing. What little warmth there is comes from the cracks, so life crowds there. | Blue floes, Warm cracks, Frost forest, Under the ice |
| **Lava world**<br>Black rock, orange light from below. | 6,100 K; day 18 h | 247 °C, 1.6 g, as its type | Lava | Plants live on heat from the ground, not light from the sky, so they are dark, thick-skinned and lit from inside where the melt shows through. | Black flows, Fire shore, Ash forest, Obsidian heights, Sulphur hollow |
| **Carbon world**<br>Graphite plains and black glass. | 5,600 K; day 28 h | 32 °C, 1.4 g, as its type | Tar lakes | Carbon is everywhere, so plants build with diamond and soot instead of wood: black stems, facets, an oily rainbow on the skin. | Graphite plain, Diamond thorn, Tar shallows, Soot chimneys |
| **Sulphur vents**<br>Yellow crusts round boiling springs. | 4,300 K; day 52 h | 107 °C, 0.8 g, as its type | Acid springs | They breathe sulphur the way ours breathe oxygen, and store what they cannot use as yellow needles. | Yellow terraces, Acid shallows, Smoking field, Dry rim |

### Strange suns

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Twilight ring**<br>One side always burns, one side always freezes. Life has the thin ring of sunset in between. | 3,000 K; no days | 11 °C, 1.15 g, 1.4 bar, N2 | Meltwater | The sun sits on the horizon and never moves, so every leaf is a sail turned sideways to it. Weak red light makes them drink all of it: they look almost black, with lit orange edges. Their own light is teal, the one colour that sun does not have. | Sunset orchard, Burning edge, Long shadow, Melt rivers, Night ice |
| **Sunless world**<br>A planet thrown out by its star, drifting in the dark. Its own heat keeps it warm; its own life lights it. | none; no days | 3 °C, 1.25 g, 60 bar, H2 | Black water | There is nothing to photosynthesise, so bodies have no colour at all. Light is only for talking: to lure, to warn, to be found by pollinators. | Lantern fields, Warm vents, Black lakes, Crystal root halls, Quiet heights |
| **Double-star meadow**<br>A white sun and a red one. Everything has two shadows. | 8,200 K and a red one; day 27 h | 18 °C, 0.85 g, 1.1 bar, N2 | Water | Plants carry two kinds of leaf, one for each sun: gold ones throw back what the red star gives, violet ones what the white one does. | Two-shadow meadow, Gold wood, Violet marsh, Red-noon ridge |
| **Pulsar planet**<br>The dead star it circles sweeps a beam across the ground forty times a minute. | 12,000 K; day 9 h | -37 °C, 1.7 g, 0.4 bar, CO2 | none | Radiation would shred a soft leaf, so plants wear metal, and live on the current each sweep of the beam drives through it. They flash in time with it. | Flash plain, Lightning wood, Iron arches, Shadow craters |
| **Ring-shadow world**<br>Rings span the sky, and their shadow lies across the land in stripes. | 6,000 K; day 21 h | 13 °C, 1 g, 1.2 bar, N2 | Water | Light arrives in bands, bright then dim, as the shadow moves with the seasons. Plants grow a shelf of leaves for each bright band and rest in between, so they come out layered and striped. | Bright band, Shade band, Shelf cliffs, Ring lagoon, Fallen-ice moor |
| **Slow-time shore**<br>So near a black hole that an hour here is a day everywhere else. | 4,600 K; no days | 8 °C, 1.3 g, 1.6 bar, N2 | Tidal sea | Light is bent before it arrives, and the tide pulls round and round, so plants grow in spirals and lenses. They hardly seem to move, because for them hardly any time has passed. | Spiral wood, Lens gardens, Tide desert, Polished heights |
| **Ultraviolet coast**<br>The light you cannot see is the strongest here, and everything answers it. | 9,400 K; day 19 h | 24 °C, 0.95 g, 0.8 bar, N2 | Water | Skins turn dangerous ultraviolet into harmless colour, the way a highlighter pen does, so they look brighter than the ground they stand on. | Highlighter reef, Neon scrub, Chalk arches, Parasol shade, Burnt crown |

### Strange seas

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Ammonia sea**<br>A cold blue sea that runs bronze where the salt is strongest. | 4,900 K; day 34 h | -55 °C, 0.9 g, 6 bar, N2 | Liquid ammonia | Metal dissolved in ammonia really is deep blue when thin and bronze when strong. The sap is that liquid, so bodies are ink blue and the thick parts shine like bronze. | Bronze shallows, Ink deeps, Ice-clay flats, Sodium cliffs, Mist islands |
| **Tar moon**<br>Orange smog over lakes of tar. It snows soot. | 5,600 K; day 380 h | -155 °C, 0.16 g, 1.5 bar, N2 | Tar | Tar is the only thing to build with, so plants are black and glossy. Amber windows let the smog's own orange light in. At a sixth of our gravity they can be all leg. | Tar shore, Soot dunes, Leg forest, Amber windows, Ice bones |
| **Metal-hydrogen shore**<br>The naked heart of a broken gas giant. Its hydrogen stayed metal, and it has waves. | 7,400 K; day 6 h | -185 °C, 2.6 g, 12 bar, H2 | Metallic hydrogen | Everything is a mirror, because a mirror is what the sea is made of. Gravity two and a half times ours keeps plants low, closed and smooth: rings, bowls and knots. | Mirror beach, Ring meadow, Neon frost, Altar mesas |
| **Dust ocean**<br>Dust so fine that it flows. It has tides, waves and drowned valleys. | 5,100 K; day 30 h | 28 °C, 0.45 g, 0.12 bar, CO2 | Dust | Roots find nothing to hold, so plants float on the dust like rafts or let the wind carry them. Turquoise throats stand out against a world that is all one pink. | Open dust, Dust strand, Mooring rocks, Pink plateaus, Drowned valleys |
| **Midnight abyss**<br>Eleven kilometres of black water under a roof of ice. No light has ever reached the floor. | none; no days | 4 °C, 0.8 g, 900 bar, H2O | The abyss | In the dark a clear body is an invisible one, so flesh is glass. Light is bait, bright and moving, and it hangs in front of a mouth. | Lure field, Vent city, Comb-jelly fall, Bone garden, Trench walls |
| **Salt-mirror world**<br>A finger of brine over a thousand miles of white salt. You walk on the sky. | 6,500 K; day 26 h | 35 °C, 0.8 g, 0.9 bar, N2 | Brine | Life that can bear so much salt guards itself with the same pink pigment that colours our own salt lakes. Salt leaves the skin as cubes. | The mirror, Cube gardens, Pink springs, Salt spires, Dry pans |
| **Acid rainforest**<br>It rains battery acid, and the forest loves it. | 6,900 K; day 60 h | 61 °C, 0.9 g, 3 bar, CO2 | Sulphuric acid | Only wax and glass stand up to acid, so leaves are thick, shiny and cup-shaped: they catch the rain and let it digest what falls in. Purple inside, a warning. | Pitcher forest, Fizzing shallows, Wax towers, Etched gorge, Purple thicket |

### Strange ground

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Glass-rain world**<br>The wind carries molten sand round from the day side, and it lands here as glass. | 6,700 K; no days | 79 °C, 1.3 g, 5 bar, CO2 | none | Plants are made of what lands on them, blue glass. They stand edge-on to the wind, sharp and swept back, and bend light into the few places they feed from. | Lee gardens, Knife steppe, Splash fields, Blue caves, Slag crests |
| **Diamond world**<br>Black ground, white fire. The gravel is worth more than the ship. | 5,400 K; day 17 h | 23 °C, 1.9 g, 0.6 bar, CO | Light oil | Plants grow their skins one layer of carbon at a time, which makes diamond. A clear facet carries light down inside, so nothing needs to be green: it needs to be cut. | Glitter plain, Facet wood, Oil hollows, Diamond pipes |
| **Crystal caves**<br>Life moved indoors. Each cave is a geode a mile across. | 5,300 K; no days | 43 °C, 1.05 g, 1.8 bar, N2 | Mineral pools | The only light comes down through purple crystal, so leaves are purple too, and the crystal itself does the work of a branch. Yellow lamps mark where the nectar is. | Amethyst halls, Citrine lamp rows, Mirror pools, Hanging roof, Slip faults |
| **Floating-stone world**<br>Its ore pushes away from its own magnetic field. Hills hang in the air. | 5,900 K; day 29 h | 21 °C, 0.7 g, 1.3 bar, N2 | Water | A hill in the air has an underside, so half the forest hangs. Iron in the sap lets a cut branch float beside its tree. | Hanging hills, Undersides, Shadow forest, Magnet springs, Broken ruin line |
| **Hollow world**<br>You stand on the inside. The far side of the world hangs overhead like a map. | 5,200 K; no days | 25 °C, 0.3 g, 2.2 bar, N2 | Water | A small sun hangs in the middle and never sets, so it is always noon and trees open like umbrellas. The shell turns to hold you down, only a third of your weight, so they tower. | Umbrella forest, Tower gardens, Curved lakes, Rib walls, Sun steppe |
| **Shattered planet**<br>Something hit it. The pieces have not finished drifting apart. | 5,000 K; day 14 h | -5 °C, 0.22 g, 0.05 bar, SO2 | The open core | Every island is lit from below by the open core, so plants keep a stony back to the sky and open their red throats downwards, to the warm side. | Island tops, Red undersides, Broken bridges, Core shore, Gravel stream |

### Strange skies

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Gas giant skies**<br>There is no ground. There is no bottom. | 6,800 K; day 10 h | -123 °C, 2.4 g, as its type | Cloud sea | Everything that sinks is crushed, so everything alive is a balloon or a sail, with skin thin enough to let the faint light right through. | Sun deck, Drift meadow, Storm band, Red under-dark |
| **Storm-eye world**<br>One storm covers the planet. You live in the calm eye, and it moves. | 5,700 K; day 16 h | 14 °C, 1.4 g, 4 bar, N2 | Water | When the wall of the storm goes over, whatever stands stiff is gone. So plants are whips and coils that spring up in the calm and lie flat in the wind. Yellow tips call the lightning down: it feeds the soil. | Calm meadow, Whip wood, Lightning moor, Surge marsh, Storm caves |
| **Spore-fog world**<br>You can hear further than you can see. | 5,000 K; day 44 h | 16 °C, 0.8 g, 2.4 bar, N2 | Milk pools | Light comes from everywhere at once, so there is no up side to a leaf: plants are balls, puffs and clouds, soft and pale, and each has a warm lamp in it to be found by. | Puff meadow, Lamp forest, Milk shallows, Above the fog, Drift hollows |
| **Reef sky**<br>The air is so heavy that coral floats in it. | 6,200 K; day 23 h | 29 °C, 0.6 g, 90 bar, SF6 | The heavy air | Air this thick holds a body up and carries food past it, as the sea does here. So the forest is a reef: tubes, fans and brains, as loud in colour as any reef, because there is light enough to be seen by. | Coral shelf, Fan edge, Tube towers, Drop gardens, The blue below |
| **Paper-air highland**<br>The whole planet stands where our highest balloons turn back. | 6,100 K; day 25 h | -10 °C, 0.38 g, 0.06 bar, CO2 | none | With no wind and little weight a leaf can be as thin as paper, folded for stiffness. White throws back the hard light; red edges are the sunscreen of the youngest growth. | Folded meadow, Red-edge slopes, Frost hollows, Edge of air, Shelter cracks |
| **Ring garden**<br>A garden on the ice boulders of a giant's rings. The planet fills half the sky. | 5,800 K; day 12 h | -101 °C, 0.02 g, almost none, H2O | Ring ice | Nothing has any weight, so there is no reason to have a top. Plants are wheels, spheres and stars, held together by themselves, gold from the light of the giant below. | Wheel drifts, Star shoal, Ice cores, Shadow side, Shepherd moon |
| **Comet garden**<br>Asleep for seventy years, awake for one summer. | 6,600 K; day 7 h | -77 °C, 0.01 g, almost none, H2O | none | When the comet nears the sun its ice boils off in jets, and plants grow along the jets as frost does on a wire: plumes, fountains and spires, all blown one way. | Jet gardens, Black crust, Tail shore, Ice pits |

### Strange life

| Planet | Star | Heat, weight, air | Liquid | Why its plants look like that | Places |
| --- | --- | --- | --- | --- | --- |
| **Fungus world**<br>The plants lost. This is what ate them. | 3,600 K; day 36 h | 17 °C, 1 g, 1.7 bar, N2 | Rot water | Nothing here needs light, so there is no green and there are no leaves. There are caps to shed rain and gills to drop spores, in the colours of rot and rust. The lime glow calls carriers for the spores. | Cap forest, Shelf cliffs, Spore barrens, Slime flats, Wreck wood, Lime undercroft |
| **Living planet**<br>It is one animal. You are standing on its skin. | 4,700 K; day 20 h | 37 °C, 0.95 g, 1.5 bar, CO2 | Blood | These are not plants on a planet but its organs: lungs that trade air, vessels that carry heat, folds that digest. Red is the iron in its blood; blue is the blood going back. | Lung meadow, Vessel wood, Gut valley, Blood shallows, Scab plain, Thought ridge |
| **Overgrown machine**<br>The builders left. The machines kept growing. | 5,500 K; day 24 h | 19 °C, 1.05 g, 1 bar, N2 | Oil and rain | Roots took up the city's metal and learnt its shapes: pipes, springs, valves. Old copper goes green, polished brass stays gold, and a red lamp still means keep away. | Brass avenue, Pipe jungle, Gear hills, Oil canals, Server caves |
| **Mirror-life world**<br>Everything is familiar, and every molecule of it is the wrong way round. | 5,772 K; day 24 h | 15 °C, 1 g, 1 bar, N2 | Water | Its leaf pigment keeps the green light ours throws away, and throws away what ours keeps. So the leaves are magenta, the flowers are green and every spiral turns left. | Magenta wood, Green-flower meadow, Reversed river, Knot heath |
| **Eternal autumn**<br>The leaves have been falling for ten thousand years. | 5,400 K; day 30 h | 8 °C, 0.9 g, 1.1 bar, N2 | Tea-brown water | The sun is always low and frost comes most nights, so a leaf lives a month. Trees draw the green back before they drop it, and what is left is what shows: red to shield it, gold that was there all along. | Falling wood, Leaf drifts, Tea lakes, Ember heath, Frost edge |

## Looking at them

`node tools/planets.mjs --out out/planets.png` draws a group of plants from one place of every new planet on its own ground and under its own sky, without a browser. `--only "Tar moon"`, `--biome 2`, `--seed 3`, `--tile 960x800 --ss 2`.

Where the numbers come from: star colours, temperatures, gravities and pressures are chosen to agree with each other and with known chemistry (ammonia is a liquid between about -78 and -33 °C at our pressure; sodium dissolved in it really turns it blue, then bronze). A few worlds rest on ideas that are only possible, not proven: metallic hydrogen that stays metal without the pressure, a hollow shell, hills of natural superconductor. Life on any of them is imagined.
