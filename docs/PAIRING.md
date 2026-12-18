# Pairing Engines

AstrobotanyJS ships three composable engines in `src/engines/` (re-exported from `src/index.js`) that multiply the 330+ base families into open-ended hybrids, recursive body plans, and self-building named species while keeping the base family registry (`FAMILIES`) completely pure.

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
