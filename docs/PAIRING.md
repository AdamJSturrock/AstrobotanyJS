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
