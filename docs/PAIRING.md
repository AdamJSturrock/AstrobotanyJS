# Pairing Engines

[← README](../README.md) · [All docs](README.md)

AstrobotanyJS ships three composable engines in `src/engines/` (re-exported from `src/index.js`) that multiply the base families into open-ended hybrids, recursive body plans, and self-building named species while keeping the base family registry (`FAMILIES`) completely pure.

## 1. Chimera Compiler (`src/engines/chimera.js`)

Every pure family is exposed as a normalised 6-slot recipe through `recipeOf(id)` and `listRecipes()`:

- `skeleton` (`form`) — limb architecture from `FORMS`
- `stem` (`stem`) — trunk/branch surface builder from `STEMS`
- `covering` (`cover`) — bark/hair/spine/curtain layer from `COVERS`
- `organ` (`tip`) — terminal head/flower/lantern from `ORGANS`
- `growth` (`growth`) — secondary tubes, streamers, or plumes from `GROWTHS`
- `roots` (`roots`) — anchorage from `ROOTS`
- `build` — original custom builder when the family defines one

Custom-build families are analysed automatically into safe cross-compatible recipes plus signature material/armour/angular dials (`matter`, `armour`, `angular`), so any pair of families — stock or custom-build — can be spliced cleanly.

```js
import { splice, grow, recipeOf } from 'astrobotanyjs'

const recipe = recipeOf('netwood')
const child = splice('netwood', 'glassbriars', 42, {
  slots: { skeleton: 'a', stem: 'b', covering: 'b', organ: 'a', growth: 'b', roots: 'a' },
  blend: 0.5, // 0 = all A shared dials & palette, 1 = all B
})
const mesh = grow(child)
```

Safety invariants enforced by `buildChimera`:

- **Scale normalisation**: `ORGAN_SCALE` calibrates every organ's radius to the target plant's height and skeleton proportions, and keeps downward-hanging organs above ground.
- **Safe envelopes**: `clampGenesFor` and `sanitiseSkeleton` keep implicit stems (`lattice`, `flesh`) stout enough that carvings never fracture into floating shards, ensure grounded stems stay connected to `y = 0`, and keep rootless/rooted motion coherent.
- **Triangle budget**: adaptive detail scaling keeps every chimera under 120k triangles at `detail = 1` and under 45k at `detail = 0.2`.
- **Hybrid naming**: `child.name` blends both parent lineages with truthful traits from the name algebra, and `child.hybrid` records `{ a, b, slots, blend }`.

## 2. Body-Plan Grammar (`src/engines/grammar.js`)

A weighted rewrite grammar builds novel, connected body plans directly from a seed, using the shared part registries as its leaves:

- **Plant**: `Axis(Crown)` | `Colony(n, Axis)` | `Carpet(n, Organ)` | `Nest(n, Axis)`
- **Crown**: `Whorl(n, Organ)` | `Umbel(n, Organ)` | `Tiers(k, Organ)` | `Fork(depth, Organ)` | `Nested(Plant)` | `Plume(n, Organ)`

```js
import { grammarPlant, expandGrammar, formatTree, crossTrees, mutateTree, grow } from 'astrobotanyjs'

const genome = grammarPlant(108)
console.log(genome.grammar.formula) // e.g. Colony(4, Axis(Tiers(3, lantern)))
const mesh = grow(genome)
```

Every `Colony` and `Nest` links its stems across the ground with stolon runners, and every `Nested` sub-plant anchors to an exact parent limb node so sway, breathing, and touch propagate without floating or slipping.

## 3. Name Algebra (`src/engines/names.js`)

Over 50 first-half prefix morphemes (`PREFIXES`) and 40+ second-half structural morphemes (`SUFFIXES`) map words directly to part overrides, dial changes, palettes, and scoring functions:

```js
import { speciesFromName, parseName, describeName, grow } from 'astrobotanyjs'

const frostlamp = speciesFromName('Frostlamp')
const mesh = grow(frostlamp)

// Inspect how any name breaks down or describe an existing genome truthfully:
parseName('Glassbriars')  // { prefixes: ['glass'], suffix: 'briar', ... }
describeName(frostlamp)   // { common, latin, prefix, suffix }
```

Because every morpheme defines both forward rules (name -> genome) and a `score(genome)` function (genome -> truthful name), `speciesFromName('Frostlamp')` builds a frosted lantern plant and every generated name reflects traits the plant actually carries.

## Reproducibility & Genome Hooks

`src/engines/index.js` attaches virtual `'chimera'` and `'grammar'` descriptors onto `FAMILIES.get` (leaving `FAMILIES.keys()`, `FAMILIES.values()`, and `FAMILIES.size` untouched) and installs additive hooks in `src/genome.js` (`HOOKS.resolve`, `HOOKS.name`, `HOOKS.evolve`, `HOOKS.vary`).

As a result, `resolve(JSON.parse(JSON.stringify(genome)))`, Studio share links (`#g=...`), and `Copy code` (`createPlant(...)`) reproduce hybrids, grammar plants, and named species identically.

## Studio: Basic vs Hybrid Mode

- **Grow (Basic)**: pure families stay untouched in the Field Guide. The bottom bar adds **Splice** (enters Hybrid mode with the current family as Parent A) and **Surprise** (grows a grammar plant).
- **Hybrid** (its own tab beside Grow and Review):
  - Pick Parent A and Parent B from the Field Guide (marked with `A` and `B` badges).
  - Toggle each of the six slots (`Skeleton`, `Stem`, `Covering`, `Heads`, `Second growth`, `Roots`) between `A` and `B`, or press **Mix** to randomise them.
  - Drag the **Blend** slider from `All A` to `All B` for shared dials and palette.
  - Both parents grow small beside the live hybrid child in 3D.
  - Press **Surprise** for a fresh grammar plant, or type any name (such as `Frostlamp`, `Glassbriars`, `Emberbrushes`) into the name box to grow the species it describes.
  - **New seed**, **Vary**, **Keep**, share links, and **Copy code** work identically to Basic mode, and hybrids are always clearly labelled with both parents named.

## Novelty and evolving planets

Two engines sit on top of genomes, crossing and planets without importing three.js, so they run in node, workers and the browser.

### Novelty archive (`src/engines/novelty.js`)

Random sampling drifts toward average shapes. A quality-diversity archive keeps the most unusual valid plant in every behavioural niche instead, so exploration spreads across silhouette, complexity, colour, glow and movement.

- `measure(plant, { detail })`: scores any grown mesh (or grows a genome at low detail) on seven cheap traits: `aspect` (height over spread), `branches`, `organs` (distinct part pivots), `hue` (dominant OKLab hue in degrees), `glow`, `motion` (mesh sway plus temperament energy), and `symmetry` (radial and bilateral balance), packed into an 8-D `vector` where hue wraps circularly.
- `quality(mesh, desc)`: returns `0..1`, rejecting empty, broken, oversized or sunken meshes.
- `nicheOf(desc, grid = DEFAULT_GRID)`: maps a plant into a 4 × 4 × 3 (48-cell) grid of **aspect** (`flat`, `wide`, `upright`, `spire`) × **complexity** (`spare`, `modest`, `lush`, `intricate`) × **energy** (`still`, `lively`, `radiant`).
- `createArchive()` / `NoveltyArchive`: holds one elite per niche cell, scored by k-NN behavioural novelty plus quality (`search({ steps, seed, detail })`, `consider`, `toJSON`, `NoveltyArchive.fromJSON`).
- `setArchive(archiveOrJson)` and `novelSpecies(seed, { archive, niche, vary })`: draw species deterministically from the archive (building a compact starter archive lazily if none was loaded). Sequential integer seeds visit every filled niche before repeating.

Generate a large headless archive and a contact sheet of the best species in each niche with `tools/novelty.mjs`:

```sh
node tools/novelty.mjs --steps 2000 --out out/novelty.json --sheet out/novelty.png
```

```js
import { novelSpecies, setArchive } from 'astrobotanyjs/engines/novelty'
import archive from './out/novelty.json' with { type: 'json' }

setArchive(archive)
const weird = novelSpecies(7)                              // deterministic draw from the archive
const spire = novelSpecies(2, { niche: { aspect: 'spire' } })
```

### Evolving planets (`src/engines/evolve.js`, re-exported from `src/planet.js`)

Rather than drawing independent random species per world, `worldFlora(planet, seed)` seeds ~20 founder families from the planet's viable habitats and runs headless generations under physical selection pressures with niche-preserving fitness sharing so several ecological guilds evolve together:

- **Gravity**: high gravity favours squat, thick, wide, well-anchored plants; low gravity favours tall slender ones.
- **Star light**: dim red stars favour broad glowing heads and active bioluminescence; bright blue stars favour reflective or shaded crowns.
- **Wind**: high wind on solid worlds favours low, flexible, anchored growth; gas and cloud worlds favour buoyant floaters and reject rollers.
- **Heat, cold, moisture, minerals**: hot worlds select for molten crust, crystal and plating; cold worlds for frost, crystal and slow tempo; wet worlds for wet, bubbly lushness; mineral and carbon worlds for crystal, sheen and cut faces.

```js
import { worldFlora, evolvePlanet, pressuresOf, fitnessOf } from 'astrobotanyjs/planet'

const flora = worldFlora('Red dwarf jungle', 42)   // deterministic species list, fast enough to run live
const run = evolvePlanet('Lava world', 42, { founders: 20, generations: 6, species: 12 })
console.log(run.pressures, run.generations)        // mean and best fitness across generations
```

Pass `{ measure: true, detail: 0.08 }` to `evolvePlanet` or `worldFlora` when you want headless generations to also grow and score each candidate's mesh geometry.
