# On Earth, and beyond it

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/families.jpg" alt="A sheet of alien plant families"></p>

AstrobotanyJS organises its alien plant families along a plain-English map of what grows on Earth — the everyday names people actually ask for (`mushroom`, `bolete`, `oak`, `fern`, `orchid`, `kelp`, `pumpkin`, `cactus`) — alongside six alien-only ideas with no Earth botanical twin.

The map lives in code:

- `src/earth/taxonomy.js` — the 17 Earth groups and 6 alien-only groups, two or three levels deep, each subtype carrying an `id`, a plain `name`, a one-line `description` and familiar `examples`.
- `src/earth/tags.js` — every family in `src/families/` tagged with every subtype it answers to, from its echo text, habitat and anatomy (a family may answer several subtypes, and families with no Earth cousin are grouped under `NO_EARTH_FAMILIES`).
- `src/earth/index.js` — lookup, tree counts, plain-English search (`searchEarth`) and coverage reporting (`coverageReport`), re-exported from `src/index.js`.
- `tools/coverage.mjs` — regenerates [docs/EARTH-COVERAGE.md](EARTH-COVERAGE.md), including the uncovered build lists `gaps-fungi`, `gaps-flora` and `gaps-other`.

## The 17 Earth groups

| Group | Subtypes | What it covers |
| --- | --- | --- |
| **Trees** (`trees`) | 25 (across Conifers, Broadleaves, Palms, Tree ferns, Cycads, Baobabs, Mangroves, Desert rosette trees, Living fossils) | Pines, spruces, cedars, redwoods, monkey puzzles, larches, yews; oaks, birches, maples, willows, eucalypts, acacias, banyans, rainforest giants, flowering and orchard trees, krummholz; feather and fan palms; tree ferns, cycads, baobabs, mangroves, Joshua/dragon/quiver trees, ginkgo. |
| **Shrubs** (`shrubs`) | 9 | Heathers and berry bushes, flowering shrubs, thorny brambles, wild roses, camellias, clipped hedges, alpine cushions, staghorn/ribbon/stick bushes and giant-leaf foliage. |
| **Flowers** (`flowers`) | 20 | Sorted by the shapes people recognise: daisies, roses, lilies, orchids, tulips, poppies, peas, irises, bell flowers, trumpets, umbels, spikes, pompoms, proteas, arums, carrion flowers, paper lanterns, violets, hibiscus, daffodils. |
| **Grasses and reeds** (`grasses`) | 7 | Meadow grasses, pampas and sawgrass, cattails/papyrus/rushes, bamboos, horsetails, turf lawns and cottongrass. |
| **Ferns** (`ferns`) | 7 | Woodland fiddlehead ferns, hart’s-tongue straps, staghorn epiphytes, floating water ferns, clubmosses, filmy/climbing ferns and whisk ferns. |
| **Mosses and liverworts** (`mosses`) | 5 | Cushion and carpet mosses, hanging mist drapes, liverworts, peat/sphagnum mosses and land hornworts. |
| **Mushrooms and fungi** (`fungi`) | 26 | Gilled mushrooms, boletes, chanterelles, parasols, ink caps, oysters, puffballs, earthstars, stinkhorns, morels, truffles, cup fungi, bird’s nests, jelly fungi, coral fungi, tooth fungi, brackets, crust fungi, cordyceps, mycelium/fairy rings, lichens, slime moulds, pin moulds, rusts/smuts, milkcaps and elfin saddles. |
| **Cacti and succulents** (`succulents`) | 9 | Columnar, barrel, night-blooming and prickly-pear cacti; agaves/aloes/rosettes, living stones, trailing bead succulents, jade/caudex succulents and welwitschia. |
| **Carnivorous plants** (`carnivores`) | 6 | Pitcher plants, Venus flytraps, sundews, bladderworts, butterworts and corkscrew plants. |
| **Climbers and vines** (`climbers`) | 6 | Ivies and wall creepers, jungle lianas, dodder/mistletoe/stranglers, air plants and bromeliads, ground creepers and split-leaf climbers. |
| **Water plants** (`water`) | 8 | Water lilies and lotuses, underwater pondweeds, seagrasses, floating pond ferns, marsh reeds, plankton blooms, water hyacinths and giant Victoria platters. |
| **Seaweeds and kelps** (`seaweeds`) | 6 | Giant kelps, drifting sargassum, red seaweeds, green sea lettuce, intertidal bladderwracks and coralline algae. |
| **Corals and anemones** (`corals`) | 12 | Animals included because they grow like gardens: staghorn, brain, plate and soft corals, organ-pipe corals, sea anemones, sponges, sea pens and sea lilies, stalked jellyfish, light-farming clams/slugs/stars, black corals and mushroom corals. |
| **Fruit** (`fruit`) | 10 | Apples/pears/citrus, grapes and vine fruit, melons and gourds, bananas/cacao/dates/tropicals, figs, wild lantern berries, strawberries, pineapples, pomegranates and currants/berries. |
| **Vegetables and tubers** (`vegetables`) | 10 | Root vegetables and onions, cauliflower/romanesco/cabbages, squashes, beans and pods, artichokes/rhubarb, nightshades, potatoes/yams, leafy greens, asparagus shoots and chillies. |
| **Herbs** (`herbs`) | 6 | Mint/basil/rosemary/lavender, dill/fennel/parsley umbels, star anise and spice pods, samphire, ginger/turmeric rhizomes and chamomile/herbal-tea plants. |
| **Crops** (`crops`) | 8 | Wheat/rice/maize cereals, vineyard and hop trellises, flax/kapok fibres, olive/cacao/date plantations, field gourds/roots, cotton, coffee/tea and sugarcane. |

## The 6 alien-only groups

Families that grow from physics, pure mathematics, crystal, animal organs, rootless drift or active predation sit under six alien-only headings — and the families with no Earth botanical cousin at all live exclusively here:

| Group | Subtypes | Examples in the library |
| --- | --- | --- |
| **Black holes** (`black-holes`) | Event-horizon blooms, Void lamps and light rings | `blackhole`, `geodepod`, `orbweaver`, `toruswort` |
| **Geometric** (`geometric`) | Polyhedra/cubes/domes, Möbius/Klein/hyperbolic forms, Helices/grids/combs/tilings | `polybloom`, `cubebloom`, `mobius`, `klein`, `gridwood`, `stairtree`, `penrose`, `spirograph` |
| **Crystal and stone** (`crystal`) | Crystal shards/geodes/bismuth, Basalt/lava/living stone, Ice/glass/rainbow films | `shardplant`, `geodepod`, `lavaspine`, `prismreed`, `rimewood`, `soapbloom`, `opalfern` |
| **Half alive** (`half-alive`) | Planted organs/pulsing bodies, Ribs/spines/moults/carapaces, Light-farming sea creatures | `lungtree`, `heartbulb`, `ribvault`, `moult`, `chrysalis`, `clamwort`, `frillback`, `wyrmroot` |
| **Floating and drifting** (`drifting`) | Air jellies/sky kelp/floating islands, Kites/parachutes/tumblers, Ocean rafts/plankton | `skybell`, `skerry`, `driftbladder`, `chainling`, `kite`, `paraseed`, `raftweed` |
| **Hunters** (`hunters`) | Lungers/jaw-trees/snap traps, Ambush pits/glowing lures, Glue whips/canopy webs | `jawtree`, `lunger`, `flytrap`, `groundmaw`, `lurewort`, `lasher`, `netvine` |

## Using the taxonomy in code

```js
import { ALL_GROUPS, familiesFor, hasEarthCousin, searchEarth, tagsOf } from './src/index.js'

familiesFor('boletes')          // ['porecap']
familiesFor('fungi')            // every fungus, lichen and slime-mould family
tagsOf('blackhole')             // ['event-horizons', 'gravity-lures']
hasEarthCousin('blackhole')     // false
searchEarth('alien rose')       // finds the Roses subtype plus any close text matches
```

## Coverage and gaps

Run `node tools/coverage.mjs` after adding or retagging families to refresh [docs/EARTH-COVERAGE.md](EARTH-COVERAGE.md). Today 178 of 180 Earth subtypes have at least one alien twin. The gaps teams closed every fungi and flora gap; two remain in `gaps-other`: mushroom corals and zoanthids, and cotton bolls.

## Twins: any Earth plant by name

`twinOf('English oak')`, `twinOf('Quercus robur')` and `twinOf('rhubarb')` give the alien twin of a plant you know. The page is [examples/twins.html](../examples/twins.html); `node tools/twins.mjs "oak,rhubarb,bladderwrack"` draws twins without a browser. There are hundreds of thousands of plant species, so this is a translator, not a list.

**What it knows.** `src/twins/table.js` holds 2,126 plants boiled down from the catalogues of ProcThreeTree (MIT, see THIRD_PARTY.md) to one line each: names, kind and form, height, leaf colour, flower or fruit colour, bark, spread and a few traits. `src/twins/rules.js` adds about 125 household names it lacks, everyday aliases ("conker", "penny bun"), and the rules. `node tools/earth-table.mjs <ProcThreeTree>` writes the table again.

**How it finds the plant.** The name as given, or its botanical name (sure). Then the genus: `Quercus rugosa` is not in the table, but Quercus is, so it grows as a cousin. Then the common noun at the end of the name: a "Himalayan bee orchid" is read as an orchid. Then spelling, one or two letters out. Then the nearest thing it can say honestly, marked `guess`. `why` always says which.

**How it picks the family.** Flowers, crops, water plants, fungi and the rest go by hand-written rules, from genus, common noun, then form. A tree that has no family of its own goes to the nearest of the hundred kin by leaf form, habit, height and spread, and takes its own leaf. Common names of trees are not trusted (a hard pear is no pear).

**What it keeps and what it turns.** It keeps the plant's size, habit, spread and leaf, and the colour of its flower or fruit, because that is how you know it. It turns the green: each genus has its own pigment, so all oaks there are one colour and all maples another. The dials that make a plant strange (bark, alien leaves, coils, light) are drawn from the genus, then moved a little by the species, so two oaks look like cousins and not copies.

**What it does not know.** Nothing outside the table and rules is looked up. For a genus it has never met, the twin is of the type, not the plant. The colours in `MORE` were chosen by eye.

### Twenty families for the thin types

`src/families/twins.js` (all `late`) gives the types that had one or two answers a stronger one: Hearthyews (yews, junipers), Goldfalls (larches), Crownforges (cycads), Gapreeds (horsetails), Paneleaves (holed climbers), Brewberries (coffee, tea and cacao by the dial `brew`), Syrupcanes (sugar cane), Corkwells (corkscrew plants), Coinrafts (duckweed, water lettuce), Thornplatters (giant water platters), Buoyblooms (water hyacinth), Whirlweeds (hornwort, pondweeds), Gulpfloats (bladderwort), Seamgrass (seagrasses), Pillowpores (boletes), Vaultruffles (truffles), Weepcaps (ink caps), Palmpads (prickly pears), Stringlights (string of pearls) and Buttermires (butterwort).
