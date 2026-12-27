# Kin: Earth's trees, turned alien

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/twins.jpg" alt="Trees of Earth beside their alien twins"></p>

Every tree here starts as a real one. ProcThreeTree, a procedural tree library for three.js (MIT, see THIRD_PARTY.md; called the source below), grows a hundred Earth species from recipes tuned by hand. Kin grows the same species as AstrobotanyJS plants, so they sway, breathe, signal, flinch and close for winter like everything else in the library. Then a single dial, `alien`, moves them away from Earth: at 0 the tree is lit but recognisable; at 1 nothing on Earth looks like it.

## How the source grows a tree

**A species is a recipe**: a few dozen numbers and names merged over a base recipe (its `src/rules.js`). The ones that shape the tree:

| Key | What it does |
| --- | --- |
| `height`, `radius` | height in metres, trunk radius in metres at that height |
| `bend`, `twist`, `irregularity`, `lean`, `trunkNoise` | how crooked the trunk is, how much the smaller limbs wander, lean of the whole tree |
| `flare`, `surfaceRoots` | the root flare at the foot, roots running over the ground |
| `branches`, `start` | how many main limbs, and how far up the trunk the crown starts |
| `spread`, `lift` | how far limbs reach (fraction of height), how much they rise |
| `forks`, `tipRadius` | side branches per limb, how thin the ends get |
| `density`, `leafSize`, `droop`, `shape` | leaves per shoot, leaf length per 10 m of tree, how much shoots hang, the leaf (oak, maple, needle, frond, pleated and 28 more) |
| `leaf`, `tips`, `bark`, `youngBark`, `barkType` | colours, and one of about twenty bark types (furrowed, plate, paper, ringed, fibrous, smooth...) |

The recipe is not the whole species. Its growth code (its `src/grow.js`, one function of about 2,700 lines) adds special cases by name: a trunk height, a reach profile and a rise rule for each species, palms that throw fronds instead of limbs, whorls for spruces, bottle trunks for baobabs, stilts for mangroves, props for banyans.

**The trunk** is one limb from the foot to `stemHeight` x height. A limb is a straight line from its origin along a delta, pushed off it by an arch (`sin(pi t)`), a lateral sway (`twist`), the trunk's slow helix and wobble (`bend`), a little noise, and smoothed once without moving its ends. Its radius tapers from the base to `tipRadius` along `(1 - t)^0.76` (0.86 for branches), with a collar where a branch leaves its parent. Some trunks have their own profile: a baobab's swollen bottle, a royal palm's crownshaft, a tree fern's root mantle. Nine short anchor roots (five on palms) splay at the foot.

**The crown** is a loop over `branches` main limbs. Limb `i` sits at `u = (i + 0.5) / branches` up the crown, at the golden angle round the trunk (or in whorls of four to six for spruces and larches, or in tiers for cedars and kapoks). It reaches `height x spread x profile(u)` sideways and climbs `rise(u)`; both functions are per species. Each main limb carries `forks` side branches, alternating left and right and shorter towards its end, and each fork carries four to nine shoots. A shoot is a short terminal twig with about 17 leaves sprayed along it (`density` scales them), each a textured card turned out from the twig by `droop`. A big oak ends up with about a thousand shoots and seventeen thousand leaves.

**Leaves** are cards cut from a texture atlas painted on a canvas: each `shape` has an outline function (lobed, toothed, lance, palmate and so on) and veins. Conifers grow needle sprigs; palms grow fronds with two ranks of leaflets; fan palms, rosettes and paddles are single big blades.

**Bark** is a procedural texture and a relief on the tube: furrows, plates, paper with lenticels, rings, fibres, peeling strips.

**Roots**: anchor flares, optional surface roots, and per species stilts (mangroves), props and hanging aerial roots (banyans), knees (bald cypress), buttress fins (kapok, fig, tualang).

**Seasons** come from dated phenology: leaves come and go (`leafFrac`), flowers open, fruit sets, foliage turns its autumn colour.

**Wind** is a vertex shader that sways branches and flutters leaves.

## How it maps onto AstrobotanyJS

| The source | Here |
| --- | --- |
| recipe numbers | the species table `src/kin/species.js`, with the genome's shared genes laid over it (`girth`, `spread`, `droop`, `lean`, `flare`, `arms`, `tiers`, `wander`, `coverDensity`, `coverLength`) |
| per-species special cases in code | data in the same table: `habit`, `stem`, `prof`, `rise`, `begin`, `arch`, `fy`, `sy`, `bl` and flags, read by one interpreter |
| trunk, limbs, forks | `growTree()` in `src/kin/tree.js` writes our skeleton: `{ nodes: [{ p, r, len, phase, t, flex }], depth }`, so `flex` (how far each point sways) and `phase` (its rhythm) come out the same way as from `Grower` |
| one bark mesh | stems: every limb through `kinTube()` (a `limbTube` that adds a ring where each child limb grows out) with Earth relief or an alien bark |
| shoots with seventeen leaf cards | a twig (a stem) and a few leaves (parts), each pivoting where it grows; fewer, larger leaves stand in for the many |
| fronds, fans, rosettes, paddles | the rachis or petiole is a stem; every leaflet is a part riding it |
| flowers, fruit | parts on the twigs and threads that hang from the limbs |
| stilts, props, knees, anchor roots | stems whose sway falls to zero at the ground |
| phenology | our alien seasons: leaves are parts, so they draw in when the season closes them and open again |
| wind shader | our one motion law (`src/motion.js` on the CPU, `src/three/material.js` in TSL), which the skeleton's `bind` already drives |

So the usual chain holds: **genome -> skeleton -> stems -> covers -> organs -> roots -> PlantMesh**, with ink, glow, skin, bind and root set on every vertex, and every part riding the body it grows on (`finish()` works out the ride).

## What is ported, what is replaced

**Ported**: the limb centre line and taper, the crown loop with its forks and shoots, the hundred species' numbers and all their crown special cases (trunk heights, reach profiles, rise rules, fork and shoot tilts, broadleaf crown shapes, whorls, tiers), the trunk profiles, the habits (feather palms, tree ferns, pinnate palms, fan palms with their dead skirts, the traveller's tree, Joshua tree and cabbage tree rosettes, forked quiver trees, Norfolk Island and Paraná pines, monkey puzzles, wind-shorn Monterey cypress, clumps, the forked Doum palm), and the roots (anchors, stilts, loops, banyan props, knees, buttresses). Leaf shapes become our leaf types.

**Replaced**: texture cards become geometry (`src/parts/kin-leaves.js`), so leaves have real outlines and can turn alien. The thousand shoots are thinned to a budget and each kept shoot carries more. Bark textures become relief and colour on the tube. The wind shader becomes our motion law, phenology our seasons, and its colours drift to the plant's palette as the dial turns. The scaffold of the Australian gums is approximated by the generic crown with their bends.

## The engine

| File | What it does |
| --- | --- |
| `src/kin/species.js` | the hundred species as data, and `kinId(name)` |
| `src/kin/tree.js` | `plan(species, dials)` and `growTree(rng, plan, budget)`: skeleton, shoots, single leaves, hanging places |
| `src/kin/bark.js` | `barkTree()`, `kinTube()`: Earth bark and alien barks |
| `src/kin/build.js` | `buildKin()` and `defineKin(species, { name, about, nouns })` |
| `src/parts/kin-leaves.js` | the leaf library: `kinLeaf()`, `leafOptions()` |
| `src/parts/kin-foliage.js` | small alien clusters: lantern, beads, sac, tendril, crystal, frill, anemone, and blossom and fruit |

A family is one line plus its words:

```js
import { defineKin } from '../kin/build.js'
defineKin('English Oak', { name: 'Gloamoaks', nouns: ['oak', 'hall', 'crown'], about: 'A broad, low-forking crown...' })
```

Its id is `kin` and the species name in lower case, letters only (`kinenglishoak`, `kingrandidiersbaobab`). Habitat follows the species' biome (temperate, boreal, montane, cloud forest, rainforest, tropical -> canopy; coastal, mediterranean, orchard, alpine -> thicket; savanna, desert -> dryland; wetland, mangrove -> mire). Height ranges over 0.65 to 1.3 times the species' own, and the shape genes over a range round its own values, so seeds differ widely while staying the species.

### The dials

Group `alien` (new genes; other families keep their defaults, which change nothing):

| Gene | Range | What it does |
| --- | --- | --- |
| `alien` | 0..1 | how far from Earth. Coils, curls, symmetry and beads grow in with it; leaf colours and bark colours drift from the species' own to the palette; leaves turn alien and are replaced; things hang; above 0.45 a few of the library's organs (the genome's `tip`: lantern, sac or anemone) crown the main limbs |
| `kinLeaves` | 0..8 | what replaces leaves: leaves, lanterns, beads, sacs, tendrils, crystals, frills, anemone crowns. The share replaced rises from alien 0.15 to 0.8; on weepers they hang from the ends of the drooping shoots |
| `kinBark` | 0..6 | what the bark becomes: bark, lattice (a net of crossing strands round a lit core), ribs (deep twisted flutes lit in the grooves), glass (a clear skin over lit vessels), flesh (swollen, wet, soft), veins (Earth bark split by a net of light). It takes over between alien 0.12 and 0.6 |
| `kinHang` | 0..6 | what hangs: nothing, bead strings, tendrils, lanterns, fruit, veils. Fruit trees and golden chains hang fruit and flower chains at any value |
| `kinCoil` | 0..1 | how far limbs spiral as they turn alien |

Group `leaf` (the leaf library, for any family): `leafType` 0..13 (the thirteen types below; kin families pin it to the species' own), `leafAlien` 0..8 (none or one of the seven alien versions), `leafAmount` 0..1 (how far the leaf goes, with `alien`), `leafScale` 0.4..2.5.

Shared genes the kin families use: `girth` (trunk radius / height), `spread`, `droop`, `lean`, `flare` (x1.3 is the recipe's flare), `arms` (main limbs x arms / 7), `tiers` (forks x tiers / 2), `wander` (bend, twist, irregularity x wander / 0.4), `coverDensity` (leaves), `coverLength` (leaf length), `tipSize` (replacements and accents), `hang` (how much hangs).

## The leaf library

`kinLeaf(ctx, mesh, frame, size, options)` grows a leaf along +y of the frame, face towards +z. Any family can call it; `leafOptions(ctx)` reads the `leaf` genes and keeps every leaf on one plant alike.

| Type | Earth example | Built as |
| --- | --- | --- |
| simple | beech, magnolia, willow (narrow) | an ovate blade on a stalk |
| lobed | oak, tulip tree | rounded lobes along the margin |
| toothed | birch, cherry, apple | a serrated ellipse |
| palmate | maple, sweetgum, baobab | lobes spread like a hand |
| compound | ash, laburnum | paired leaflets and one at the end |
| pinnate | acacia, silk tree, palo verde | many small leaflets |
| needle | pines, spruces | a fan of needles |
| scale | cypress, araucaria | a feathery spray |
| frond | fern pinnae | deeply cut lobes |
| blade | palm leaflets, yucca swords | a folded strap |
| peltate | lotus, nasturtium | a disc held on a central stalk |
| heart | redbud, sea grape | a cordate blade |
| fan | ginkgo, fan palms | a pleated fan, split at the edge on palms |

Alien versions, each blended in by `amount`: **translucent** (passes light, lit rim), **veined** (veins of light on a darker blade), **frilled** (ruffled margin), **beaded** (lit beads along the edge), **tendrils** (the tip splits into curling threads), **crystal** (faceted and glassy with a prism at the tip), **eyed** (eye-spot rings with a lit pupil). Every leaf calls `flex` along its length and can share a pivot with what it grows on.

## Budget and checks

At full detail the eight families average 53k to 93k triangles, with no seed over 120k, and grow in 75 to 190 ms on average (the slowest seed 280 ms); at detail 0.2 they are 14k to 25k. Shoots are thinned to 300 at full detail (`ctx.count`), leaflets to 1,700, araucaria forks to a limb budget, and alien trimmings (beads, prisms, split ends) grow on a share of the leaves when a plant carries thousands. All hundred species grow clean at detail 0.2, Earthly and alien (`test/kin.test.mjs`).

`tools/joins.mjs`: no floating pieces in any of the hundred species (two seeds each); every limb starts in a closed point inside its parent and on a ring of it, and so does every shoot and hanging thing, so the open edges left are small (a fraction of the height or none). `tools/tears.mjs`: oak and mangrove pass, baobab sits at the limit (1.2 percent), and the others slip 1.4 (spruce) to 4.8 (tree fern) percent of their height, always between leaves of different shoots or fronds that overlap: under a beat each part shrinks towards its own pivot, so two overlapping leaves with pivots far apart move apart by that distance times the squeeze. No leaf or cluster slips against the limb it grows from.

## Known limits

- Leaves are fewer and larger than on Earth, so close up a crown is a cloud of a few thousand leaves rather than tens of thousands.
- The Australian gums' scaffold is the generic crown with their bends, not the original scaffold.
- The California fan palm's crown reads as a dense ball of fans; the traveller's tree paddles are broad ovals. Both are worth tuning when their families are built.
- Library organs used as accents are scaled down copies; some of them leave open edges of their own, so the accents use lantern, sac and anemone only.
- The Studio's editor lists the genes of a family by group; until it lists `alien` and `leaf`, set those dials through a genome (`#g=` link or code).

## The hundred hand-tuned species

The source holds 1,737 models (696 trees, 203 shrubs, 107 grasses, 326 wildflowers, 42 crops, 19 ferns, 265 other botanical presets, 54 scenery assets and 25 rocks), but only the species in its own recipe table, before the regional and catalogue collections are merged in, are tuned by hand. There are exactly 100, all trees or tree-like plants. The first eight are built here as families; the rest are listed by team at the end.


## The first eight families

| Species | Family | Alien name | Lives in | What turns alien |
| --- | --- | --- | --- | --- |
| Blue Spruce (conifer) | `kinbluespruce` | Hoarfirs | canopy | whorls coil, needles split or crystallise, tiers hang with beads |
| English Oak (broadleaf) | `kinenglishoak` | Gloamoaks | canopy | furrows fill with light, leaves turn to glass or eyes, lanterns crown the limbs |
| Coconut Palm (palm) | `kincoconutpalm` | Tidefronds | canopy | leaflets curl or swell into sacs, the trunk swells in beads |
| Tasmanian Tree Fern (tree fern) | `kintasmaniantreefern` | Unfurlers | canopy | pinnae go translucent and lit, frills open in the crown |
| African Baobab (baobab) | `kinafricanbaobab` | Cisternwoods | dryland | the trunk pinches into beads, turns to glass or flesh |
| Weeping Willow (weeping tree) | `kinweepingwillow` | Mournveils | canopy | curtains become strings of beads, threads and lanterns |
| Joshua Tree (desert tree) | `kinjoshuatree` | Duneswords | dryland | arms coil, swords go to crystal, anemone crowns open |
| Red Mangrove (mangrove) | `kinredmangrove` | Stiltwalkers | mire | stilts glow along their length, lanterns hang over the water |

## Proposal: the wider library

Not built now. The source's other plants come from their own growers, and each could become a kin engine of its own on the same plan (port the grower, keep its presets as data, lay the alien dial over it):

- **Shrubs (203)**: canes from a shared root collar (its `src/plants/shrub.js`, `src/plants/woody-shoots.js`) in fountain, columnar, vase, prostrate, layered and cushion habits. Here: a `kinShrub` habit in `src/kin/tree.js` that grows canes from the foot instead of one trunk, then the same leaves, clusters and hanging things. Habitat thicket. The alien answer: canes that glow at their tips and close like fingers.
- **Grasses (107)**: tussocks of blades and seed heads (its `src/plants/tussock.js`). Here: a clump of `blade` leaves from the leaf library with alien versions (crystal, tendrils), seed heads as beads. Habitat meadow.
- **Wildflowers (326)**: stems, leaves and flower heads from a flower grammar (its `src/plants/flowers.js`, inflorescences). Here: the library's own organs (`ORGANS.starbloom`, `umbel`, `spiretower`) on kin stems with kin leaves, so each Earth flower keeps its arrangement and gets an alien head. Habitat bloom.
- **Crops (42)**: rows of plants through a farm calendar (its `src/plants/crop-geometry.js`). Here: single crop plants as families, their fruit as `FOLIAGE.fruit` turning to lanterns and sacs.
- **Ferns (19)**: ground ferns (its `src/plants/fern-geometry.js`). Here: the tree-fern frond code without a trunk: a rosette of `frond` leaves with croziers that uncurl, and alien pinnae.
- **Other botanical presets (265)**: mosses, lichens, fungi, orchids, air plants, corals. Many already have answers in the library (see `docs/EARTH.md`); the rest would join the leaf library as new types.

## The species, one by one

| # | Species | Botanical name | Kind | Biome | Habit | Leaf | Bark |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | English Oak | *Quercus robur* | broadleaf | temperate | tree | oak | furrowed |
| 2 | Silver Birch | *Betula pendula* | broadleaf | boreal | tree | oval | paper |
| 3 | Red Maple | *Acer rubrum* | broadleaf | temperate | tree | maple | lenticel |
| 4 | Blue Spruce | *Picea pungens* | conifer | montane | spruce | needle | scaly |
| 5 | Golden Ash | *Fraxinus excelsior* | broadleaf | temperate | tree | compound | diamond |
| 6 | Scots Pine | *Pinus sylvestris* | conifer | boreal | conifer | pine | plate |
| 7 | Cherry Bloom | *Prunus serrulata* | flowering | temperate | tree | bloom | satin |
| 8 | Lombardy | *Populus nigra* | broadleaf | temperate | tree | oval | furrowed |
| 9 | Weeping Willow | *Salix babylonica* | broadleaf | wetland | tree | lance | reticulate |
| 10 | River Red Gum | *Eucalyptus camaldulensis* | broadleaf | temperate | tree | lance | spotted |
| 11 | Flat-top Acacia | *Vachellia tortilis* | broadleaf | desert | tree | compound | furrowed |
| 12 | Japanese Maple | *Acer palmatum* | broadleaf | temperate | tree | maple | lenticel |
| 13 | Coconut Palm | *Cocos nucifera* | palm | tropical | palm | frond | ringed |
| 14 | Atlas Cedar | *Cedrus atlantica* | conifer | mediterranean | conifer | pine | block |
| 15 | Jacaranda | *Jacaranda mimosifolia* | flowering | tropical | tree | bloom | furrowed |
| 16 | Italian Cypress | *Cupressus sempervirens* | conifer | mediterranean | conifer | needle | fibrous |
| 17 | African Baobab | *Adansonia digitata* | broadleaf | savanna | tree | palmate | smooth |
| 18 | Coast Redwood | *Sequoia sempervirens* | conifer | cloudforest | conifer | needle | fibrous |
| 19 | Ginkgo | *Ginkgo biloba* | broadleaf | temperate | tree | fan | reticulate |
| 20 | Mediterranean Olive | *Olea europaea* | broadleaf | mediterranean | tree | lance | furrowed |
| 21 | Monkey Puzzle | *Araucaria araucana* | conifer | montane | puzzle | scale | scaly |
| 22 | Indian Banyan | *Ficus benghalensis* | broadleaf | tropical | tree | oval | smooth |
| 23 | Royal Poinciana | *Delonix regia* | flowering | tropical | tree | flame | mottled |
| 24 | Bald Cypress | *Taxodium distichum* | conifer | wetland | conifer | needle | fibrous |
| 25 | European Beech | *Fagus sylvatica* | broadleaf | temperate | tree | oval | smooth |
| 26 | Italian Stone Pine | *Pinus pinea* | conifer | mediterranean | conifer | pine | block |
| 27 | Eastern Redbud | *Cercis canadensis* | flowering | temperate | tree | redbud | shaggy |
| 28 | Joshua Tree | *Yucca brevifolia* | broadleaf | desert | rosette | sword | fibrous |
| 29 | Red Mangrove | *Rhizophora mangle* | broadleaf | mangrove | tree | oval | furrowed |
| 30 | Bismarck Palm | *Bismarckia nobilis* | palm | savanna | fan | pleated | ringed |
| 31 | European Larch | *Larix decidua* | conifer | montane | conifer | needle | scaly |
| 32 | Rainbow Eucalyptus | *Eucalyptus deglupta* | broadleaf | rainforest | tree | lance | rainbow |
| 33 | Quaking Aspen | *Populus tremuloides* | broadleaf | montane | tree | round | lenticel |
| 34 | Golden Chain Tree | *Laburnum anagyroides* | flowering | montane | tree | raceme | fine |
| 35 | Kapok | *Ceiba pentandra* | broadleaf | rainforest | tree | palmate | smooth |
| 36 | Norway Spruce | *Picea abies* | conifer | montane | spruce | needle | scaly |
| 37 | Douglas Fir | *Pseudotsuga menziesii* | conifer | cloudforest | spruce | needle | furrowed |
| 38 | Black Spruce | *Picea mariana* | conifer | boreal | spruce | needle | scaly |
| 39 | Eastern White Pine | *Pinus strobus* | conifer | montane | conifer | pine | furrowed |
| 40 | Japanese Black Pine | *Pinus thunbergii* | conifer | coastal | conifer | pine | furrowed |
| 41 | Deodar Cedar | *Cedrus deodara* | conifer | montane | conifer | pine | plate |
| 42 | Canary Island Date Palm | *Phoenix canariensis* | palm | coastal | palm | frond | ringed |
| 43 | California Fan Palm | *Washingtonia filifera* | palm | desert | fan | pleated | ringed |
| 44 | Cabbage Tree | *Cordyline australis* | broadleaf | wetland | rosette | sword | furrowed |
| 45 | Sugar Maple | *Acer saccharum* | broadleaf | temperate | tree | maple | shaggy |
| 46 | American Sycamore | *Platanus occidentalis* | broadleaf | temperate | tree | maple | lace |
| 47 | Northern Red Oak | *Quercus rubra* | broadleaf | temperate | tree | oak | reticulate |
| 48 | Sweetgum | *Liquidambar styraciflua* | broadleaf | wetland | tree | star | reticulate |
| 49 | European Hornbeam | *Carpinus betulus* | broadleaf | temperate | tree | oval | smooth |
| 50 | Southern Magnolia | *Magnolia grandiflora* | flowering | temperate | tree | magnolia | lenticel |
| 51 | Golden Trumpet Tree | *Handroanthus chrysotrichus* | flowering | tropical | tree | bloom | furrowed |
| 52 | Silk Floss Tree | *Ceiba speciosa* | flowering | tropical | tree | floss | smooth |
| 53 | Cork Oak | *Quercus suber* | broadleaf | mediterranean | tree | oval | cork |
| 54 | Marula | *Sclerocarya birrea* | broadleaf | savanna | tree | compound | plate |
| 55 | Moreton Bay Fig | *Ficus macrophylla* | broadleaf | cloudforest | tree | oval | smooth |
| 56 | Pōhutukawa | *Metrosideros excelsa* | flowering | coastal | tree | brush | furrowed |
| 57 | Norfolk Island Pine | *Araucaria heterophylla* | conifer | coastal | araucaria | needle | scaly |
| 58 | Grandidier’s Baobab | *Adansonia grandidieri* | broadleaf | tropical | tree | palmate | smooth |
| 59 | Himalayan Birch | *Betula utilis* | broadleaf | montane | tree | oval | scroll |
| 60 | Blue Palo Verde | *Parkinsonia florida* | flowering | desert | tree | flame | smooth |
| 61 | Paraná Pine | *Araucaria angustifolia* | conifer | cloudforest | araucaria | scale | scaly |
| 62 | Persian Silk Tree | *Albizia julibrissin* | flowering | temperate | tree | silk | fine |
| 63 | Windmill Palm | *Trachycarpus fortunei* | palm | montane | fan | pleated | fibrous |
| 64 | Fever Tree | *Vachellia xanthophloea* | broadleaf | savanna | tree | compound | smooth |
| 65 | American Tulip Tree | *Liriodendron tulipifera* | broadleaf | temperate | tree | tulip | furrowed |
| 66 | Cuban Royal Palm | *Roystonea regia* | palm | wetland | palm | frond | fine |
| 67 | Tamarack | *Larix laricina* | conifer | boreal | conifer | needle | scaly |
| 68 | Golden Wattle | *Acacia pycnantha* | flowering | mediterranean | tree | wattle | fine |
| 69 | Quiver Tree | *Aloidendron dichotomum* | broadleaf | desert | aloe | succulent | smooth |
| 70 | Brazil Nut Tree | *Bertholletia excelsa* | broadleaf | rainforest | tree | oval | furrowed |
| 71 | Tasmanian Tree Fern | *Dicksonia antarctica* | fern | cloudforest | palm | fern | fibrous |
| 72 | Chilean Firebush | *Embothrium coccineum* | flowering | cloudforest | tree | firebush | fine |
| 73 | Doum Palm | *Hyphaene thebaica* | palm | desert | fan | pleated | ringed |
| 74 | Snow Gum | *Eucalyptus pauciflora* | broadleaf | alpine | tree | lance | spotted |
| 75 | Siberian Fir | *Abies sibirica* | conifer | boreal | spruce | needle | fine |
| 76 | Guanacaste | *Enterolobium cyclocarpum* | broadleaf | savanna | tree | compound | furrowed |
| 77 | Açaí Palm | *Euterpe oleracea* | palm | rainforest | pinnate | frond | ringed |
| 78 | Desert Ironwood | *Olneya tesota* | flowering | desert | tree | flame | plate |
| 79 | Kauri | *Agathis australis* | conifer | cloudforest | conifer | lance | lace |
| 80 | Lenga Beech | *Nothofagus pumilio* | broadleaf | alpine | tree | round | plate |
| 81 | Loop-root Mangrove | *Rhizophora mucronata* | broadleaf | mangrove | tree | oval | box |
| 82 | Date Palm | *Phoenix dactylifera* | palm | desert | palm | frond | ringed |
| 83 | Jack Pine | *Pinus banksiana* | conifer | boreal | conifer | pine | block |
| 84 | Black Alder | *Alnus glutinosa* | broadleaf | wetland | tree | round | block |
| 85 | Tualang | *Koompassia excelsa* | broadleaf | rainforest | tree | compound | fine |
| 86 | Great Basin Bristlecone Pine | *Pinus longaeva* | conifer | alpine | conifer | pine | furrowed |
| 87 | Swiss Stone Pine | *Pinus cembra* | conifer | alpine | conifer | pine | plate |
| 88 | Himalayan Rhododendron | *Rhododendron arboreum* | flowering | montane | tree | rhododendron | plate |
| 89 | Mountain Birch | *Betula pubescens subsp. czerepanovii* | broadleaf | alpine | tree | round | paper |
| 90 | Andean Polylepis | *Polylepis tarapacana* | broadleaf | alpine | tree | compound | scroll |
| 91 | Silver Tree Fern | *Cyathea dealbata* | fern | cloudforest | palm | fern | fibrous |
| 92 | Chilean Wine Palm | *Jubaea chilensis* | palm | mediterranean | palm | frond | ringed |
| 93 | Traveller’s Tree | *Ravenala madagascariensis* | broadleaf | rainforest | traveller | paddle | ringed |
| 94 | Sea Grape | *Coccoloba uvifera* | broadleaf | tropical | tree | seagrape | mottled |
| 95 | Argan Tree | *Sideroxylon spinosum* | broadleaf | mediterranean | tree | oval | furrowed |
| 96 | Sweet Orange | *Citrus × sinensis* | broadleaf | mediterranean | tree | citrus | fine |
| 97 | Apple Tree | *Malus domestica* | broadleaf | orchard | tree | apple | plate |
| 98 | Ghaf Tree | *Prosopis cineraria* | broadleaf | desert | tree | compound | furrowed |
| 99 | Mexican Weeping Pine | *Pinus patula* | conifer | montane | spruce | pine | plate |
| 100 | Monterey Cypress | *Hesperocyparis macrocarpa* | conifer | mediterranean | coast | needle | furrowed |

Habit names: `tree` the generic crown, `conifer` the generic crown with conifer forks and shoots, `spruce` whorled spires, `palm` feather fronds (and tree ferns), `pinnate` a palm without its own frond table, `fan` fan palms, `traveller`, `rosette` (Joshua and cabbage trees), `aloe` (quiver tree), `araucaria` (Norfolk Island and Paraná pines), `puzzle` (monkey puzzle), `coast` (Monterey cypress).

## kin1, kin2 and kin3

The 92 species not yet built, for three teams. 92 does not split evenly, so kin1 and kin2 have 31 and kin3 has 30. They were dealt in turn from a list sorted by biome and habit, so every list holds forests, deserts, wetlands, mountains and palms. Each team adds its families to its own file (`src/families/kin1.js` and so on) with `defineKin(species, { name, about, nouns })`: an alien name of its own, one paragraph saying what is Earthly about it and what is not, and five nouns for its species names. Then draw eight fresh seeds at alien 0, 0.5 and 1 and look at them.

### kin1

31 species; alpine 2, boreal 2, cloudforest 3, coastal 1, desert 3, mediterranean 3, montane 4, rainforest 2, savanna 2, temperate 5, tropical 2, wetland 2.

| Species | Id | Botanical name | Biome | Lives in | Habit |
| --- | --- | --- | --- | --- | --- |
| Açaí Palm | `kinacaipalm` | *Euterpe oleracea* | rainforest | canopy | pinnate |
| Andean Polylepis | `kinandeanpolylepis` | *Polylepis tarapacana* | alpine | thicket | tree |
| Bismarck Palm | `kinbismarckpalm` | *Bismarckia nobilis* | savanna | dryland | fan |
| Black Alder | `kinblackalder` | *Alnus glutinosa* | wetland | mire | tree |
| Black Spruce | `kinblackspruce` | *Picea mariana* | boreal | canopy | spruce |
| Blue Palo Verde | `kinbluepaloverde` | *Parkinsonia florida* | desert | dryland | tree |
| California Fan Palm | `kincaliforniafanpalm` | *Washingtonia filifera* | desert | dryland | fan |
| Cherry Bloom | `kincherrybloom` | *Prunus serrulata* | temperate | canopy | tree |
| Chilean Firebush | `kinchileanfirebush` | *Embothrium coccineum* | cloudforest | canopy | tree |
| Chilean Wine Palm | `kinchileanwinepalm` | *Jubaea chilensis* | mediterranean | thicket | palm |
| Cork Oak | `kincorkoak` | *Quercus suber* | mediterranean | thicket | tree |
| Cuban Royal Palm | `kincubanroyalpalm` | *Roystonea regia* | wetland | mire | palm |
| European Hornbeam | `kineuropeanhornbeam` | *Carpinus betulus* | temperate | canopy | tree |
| European Larch | `kineuropeanlarch` | *Larix decidua* | montane | canopy | conifer |
| Ghaf Tree | `kinghaftree` | *Prosopis cineraria* | desert | dryland | tree |
| Grandidier’s Baobab | `kingrandidiersbaobab` | *Adansonia grandidieri* | tropical | canopy | tree |
| Himalayan Rhododendron | `kinhimalayanrhododendron` | *Rhododendron arboreum* | montane | canopy | tree |
| Italian Stone Pine | `kinitalianstonepine` | *Pinus pinea* | mediterranean | thicket | conifer |
| Japanese Black Pine | `kinjapaneseblackpine` | *Pinus thunbergii* | coastal | thicket | conifer |
| Japanese Maple | `kinjapanesemaple` | *Acer palmatum* | temperate | canopy | tree |
| Kapok | `kinkapok` | *Ceiba pentandra* | rainforest | canopy | tree |
| Marula | `kinmarula` | *Sclerocarya birrea* | savanna | dryland | tree |
| Moreton Bay Fig | `kinmoretonbayfig` | *Ficus macrophylla* | cloudforest | canopy | tree |
| Mountain Birch | `kinmountainbirch` | *Betula pubescens subsp. czerepanovii* | alpine | thicket | tree |
| Norway Spruce | `kinnorwayspruce` | *Picea abies* | montane | canopy | spruce |
| Paraná Pine | `kinparanapine` | *Araucaria angustifolia* | cloudforest | canopy | araucaria |
| Persian Silk Tree | `kinpersiansilktree` | *Albizia julibrissin* | temperate | canopy | tree |
| Royal Poinciana | `kinroyalpoinciana` | *Delonix regia* | tropical | canopy | tree |
| Scots Pine | `kinscotspine` | *Pinus sylvestris* | boreal | canopy | conifer |
| Southern Magnolia | `kinsouthernmagnolia` | *Magnolia grandiflora* | temperate | canopy | tree |
| Windmill Palm | `kinwindmillpalm` | *Trachycarpus fortunei* | montane | canopy | fan |

### kin2

31 species; alpine 2, boreal 2, cloudforest 2, coastal 2, desert 2, mangrove 1, mediterranean 3, montane 4, rainforest 2, savanna 1, temperate 6, tropical 2, wetland 2.

| Species | Id | Botanical name | Biome | Lives in | Habit |
| --- | --- | --- | --- | --- | --- |
| American Sycamore | `kinamericansycamore` | *Platanus occidentalis* | temperate | canopy | tree |
| Argan Tree | `kinargantree` | *Sideroxylon spinosum* | mediterranean | thicket | tree |
| Cabbage Tree | `kincabbagetree` | *Cordyline australis* | wetland | mire | rosette |
| Coast Redwood | `kincoastredwood` | *Sequoia sempervirens* | cloudforest | canopy | conifer |
| Deodar Cedar | `kindeodarcedar` | *Cedrus deodara* | montane | canopy | conifer |
| Desert Ironwood | `kindesertironwood` | *Olneya tesota* | desert | dryland | tree |
| Doum Palm | `kindoumpalm` | *Hyphaene thebaica* | desert | dryland | fan |
| Eastern Redbud | `kineasternredbud` | *Cercis canadensis* | temperate | canopy | tree |
| Fever Tree | `kinfevertree` | *Vachellia xanthophloea* | savanna | dryland | tree |
| Ginkgo | `kinginkgo` | *Ginkgo biloba* | temperate | canopy | tree |
| Golden Chain Tree | `kingoldenchaintree` | *Laburnum anagyroides* | montane | canopy | tree |
| Golden Wattle | `kingoldenwattle` | *Acacia pycnantha* | mediterranean | thicket | tree |
| Great Basin Bristlecone Pine | `kingreatbasinbristleconepine` | *Pinus longaeva* | alpine | thicket | conifer |
| Indian Banyan | `kinindianbanyan` | *Ficus benghalensis* | tropical | canopy | tree |
| Lombardy | `kinlombardy` | *Populus nigra* | temperate | canopy | tree |
| Loop-root Mangrove | `kinlooprootmangrove` | *Rhizophora mucronata* | mangrove | mire | tree |
| Mediterranean Olive | `kinmediterraneanolive` | *Olea europaea* | mediterranean | thicket | tree |
| Monkey Puzzle | `kinmonkeypuzzle` | *Araucaria araucana* | montane | canopy | puzzle |
| Norfolk Island Pine | `kinnorfolkislandpine` | *Araucaria heterophylla* | coastal | thicket | araucaria |
| Pōhutukawa | `kinpohutukawa` | *Metrosideros excelsa* | coastal | thicket | tree |
| Quaking Aspen | `kinquakingaspen` | *Populus tremuloides* | montane | canopy | tree |
| Rainbow Eucalyptus | `kinrainboweucalyptus` | *Eucalyptus deglupta* | rainforest | canopy | tree |
| Red Maple | `kinredmaple` | *Acer rubrum* | temperate | canopy | tree |
| Sea Grape | `kinseagrape` | *Coccoloba uvifera* | tropical | canopy | tree |
| Siberian Fir | `kinsiberianfir` | *Abies sibirica* | boreal | canopy | spruce |
| Silver Birch | `kinsilverbirch` | *Betula pendula* | boreal | canopy | tree |
| Silver Tree Fern | `kinsilvertreefern` | *Cyathea dealbata* | cloudforest | canopy | palm |
| Snow Gum | `kinsnowgum` | *Eucalyptus pauciflora* | alpine | thicket | tree |
| Sugar Maple | `kinsugarmaple` | *Acer saccharum* | temperate | canopy | tree |
| Sweetgum | `kinsweetgum` | *Liquidambar styraciflua* | wetland | mire | tree |
| Traveller’s Tree | `kintravellerstree` | *Ravenala madagascariensis* | rainforest | canopy | traveller |

### kin3

30 species; alpine 2, boreal 2, cloudforest 2, coastal 1, desert 3, mediterranean 4, montane 3, orchard 1, rainforest 2, savanna 1, temperate 5, tropical 3, wetland 1.

| Species | Id | Botanical name | Biome | Lives in | Habit |
| --- | --- | --- | --- | --- | --- |
| American Tulip Tree | `kinamericantuliptree` | *Liriodendron tulipifera* | temperate | canopy | tree |
| Apple Tree | `kinappletree` | *Malus domestica* | orchard | thicket | tree |
| Atlas Cedar | `kinatlascedar` | *Cedrus atlantica* | mediterranean | thicket | conifer |
| Bald Cypress | `kinbaldcypress` | *Taxodium distichum* | wetland | mire | conifer |
| Brazil Nut Tree | `kinbrazilnuttree` | *Bertholletia excelsa* | rainforest | canopy | tree |
| Canary Island Date Palm | `kincanaryislanddatepalm` | *Phoenix canariensis* | coastal | thicket | palm |
| Date Palm | `kindatepalm` | *Phoenix dactylifera* | desert | dryland | palm |
| Douglas Fir | `kindouglasfir` | *Pseudotsuga menziesii* | cloudforest | canopy | spruce |
| Eastern White Pine | `kineasternwhitepine` | *Pinus strobus* | montane | canopy | conifer |
| European Beech | `kineuropeanbeech` | *Fagus sylvatica* | temperate | canopy | tree |
| Flat-top Acacia | `kinflattopacacia` | *Vachellia tortilis* | desert | dryland | tree |
| Golden Ash | `kingoldenash` | *Fraxinus excelsior* | temperate | canopy | tree |
| Golden Trumpet Tree | `kingoldentrumpettree` | *Handroanthus chrysotrichus* | tropical | canopy | tree |
| Guanacaste | `kinguanacaste` | *Enterolobium cyclocarpum* | savanna | dryland | tree |
| Himalayan Birch | `kinhimalayanbirch` | *Betula utilis* | montane | canopy | tree |
| Italian Cypress | `kinitaliancypress` | *Cupressus sempervirens* | mediterranean | thicket | conifer |
| Jacaranda | `kinjacaranda` | *Jacaranda mimosifolia* | tropical | canopy | tree |
| Jack Pine | `kinjackpine` | *Pinus banksiana* | boreal | canopy | conifer |
| Kauri | `kinkauri` | *Agathis australis* | cloudforest | canopy | conifer |
| Lenga Beech | `kinlengabeech` | *Nothofagus pumilio* | alpine | thicket | tree |
| Mexican Weeping Pine | `kinmexicanweepingpine` | *Pinus patula* | montane | canopy | spruce |
| Monterey Cypress | `kinmontereycypress` | *Hesperocyparis macrocarpa* | mediterranean | thicket | coast |
| Northern Red Oak | `kinnorthernredoak` | *Quercus rubra* | temperate | canopy | tree |
| Quiver Tree | `kinquivertree` | *Aloidendron dichotomum* | desert | dryland | aloe |
| River Red Gum | `kinriverredgum` | *Eucalyptus camaldulensis* | temperate | canopy | tree |
| Silk Floss Tree | `kinsilkflosstree` | *Ceiba speciosa* | tropical | canopy | tree |
| Sweet Orange | `kinsweetorange` | *Citrus × sinensis* | mediterranean | thicket | tree |
| Swiss Stone Pine | `kinswissstonepine` | *Pinus cembra* | alpine | thicket | conifer |
| Tamarack | `kintamarack` | *Larix laricina* | boreal | canopy | conifer |
| Tualang | `kintualang` | *Koompassia excelsa* | rainforest | canopy | tree |
