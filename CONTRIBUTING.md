# Contributing to AstrobotanyJS

Thank you for wanting to help grow this garden. Whether you have a strange idea for a plant nobody has seen before, want to write a new family in code, or found a bug, you are welcome here.

Everyone participating in this repository agrees to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Have an idea?

You do not need to write any code to contribute a plant.

If you have an idea for a weird, beautiful alien plant family, **[open a Plant idea issue](https://github.com/AdamJSturrock/AstrobotanyJS/issues/new?template=plant-idea.yml)**. Tell us what you would call it, where it grows, its Earth cousin (if any), what makes it alien, how it moves or glows, and drop in a rough sketch or reference image if you have one.

Ideas should be original — inspired by real biology, mathematics, geology or your own imagination, rather than plants or creatures from films, games or other artists.

## Want to build it?

New here? [docs/ADD-A-FAMILY.md](docs/ADD-A-FAMILY.md) gets a first small family growing. Before writing code for a real one, read **[docs/CONTRACTS.md](docs/CONTRACTS.md)** — it is short and explains the coordinate system, part registries, mesh brush, motion, touch and art rules. You will also want to keep **[src/families/registry.js](src/families/registry.js)** open for `defineFamily`, `GENES` and `HABITATS`, and look at **[src/families/netwood.js](src/families/netwood.js)** as a finished family to copy from (or **[src/families/adrift.js](src/families/adrift.js)** for families with a custom `build(ctx, m)`).

### Step by step: adding a new family

1. **Set up locally.**
   ```sh
   git clone https://github.com/AdamJSturrock/AstrobotanyJS.git
   cd AstrobotanyJS
   npm install
   npm run dev
   ```
   This starts the Studio at `http://localhost:5190` so you can explore existing families and test your own live in the browser (see [docs/STUDIO.md](docs/STUDIO.md)).

2. **Design the family first.**
   Decide what habitat it belongs to (one of `HABITATS` in [src/families/registry.js](src/families/registry.js)), what Earth group it answers to (`echo`), what makes it unmistakably alien, and how different seeds should vary in body plan.

3. **Create your family file (and any custom parts).**
   Add a module under `src/families/` (for example `src/families/myplant.js`) that calls `defineFamily({ ... })`, using [src/families/netwood.js](src/families/netwood.js) as a template:
   - Give it a unique `id`, a plural `name`, a `habitat` from `HABITATS`, an `echo`, a plain-English `about`, a `height` range in metres, `nouns` for generated common names, `late: true` so old seeds keep their plants, and ranges for `genes` (either from `GENES` in `src/families/registry.js`, or extra family-specific genes as `[min, max, default, label, group]`).
   - Add `water: true` if it lives underwater in a current.
   - Give it its own anatomy: register new reusable parts in `FORMS` (`src/core/skeleton.js`), `STEMS` (`src/parts/stems.js`), `COVERS` (`src/parts/covers.js`), `GROWTHS` (`src/parts/growths.js`) or `ORGANS` (`src/parts/organs.js`) from a parts file under `src/parts/`, or supply a custom `build(ctx, m)` on the family (you can still call helpers on `stock` from `src/grow.js`). Reusable parts have global names and must work on any family, because `cross()` mixes parts between species.
   - Build geometry in metres (`+Y` up, foot at `[0, 0, 0]`) with `surface`, `tube` and `turned` (`src/core/shapes.js`), `crown()` (`src/parts/crown.js`) for cups and discs, `implicit` and `limbField` (`src/core/implicit.js`) for melted, porous or netted flesh, and the sticky brush on `PlantMesh` (`src/core/mesh.js`).

4. **Register the family.**
   Import your new file in **[src/families/index.js](src/families/index.js)**:
   ```js
   import './myplant.js'
   ```
   Once imported there, the library, planets, naming, Studio and check scripts pick it up automatically.

5. **Inspect fresh seeds in the Studio and offline.**
   Judge at least eight fresh seeds you have not hand-tuned for — by day, at night, in motion, close up, and as a silhouette. Once you are happy with it, pick a strong seed for `poster`.

6. **Run every check and open a pull request.**
   See [Checks before opening a pull request](#checks-before-opening-a-pull-request) below, and attach a picture sheet from `tools/sheet.mjs` to your PR.

### What makes a family good here

These rules summarise [docs/CONTRACTS.md](docs/CONTRACTS.md) and what reviewers look for:

- **Its own anatomy.** A new family should bring new forms, stems, organs or a custom `build(ctx, m)` rather than only re-tuning dials on stock parts.
- **Seeds differ in body plan, not only colour.** Every family should be recognisable as a black silhouette, and no two seeds of it should share the same silhouette. Vary branching plans, proportions and organ arrangements across seeds.
- **Nothing floats unless the whole plant drifts.** Every piece must join the rest of the plant or stand on the ground (`y = 0`), with dressed joins (flared or tapered — no plain tube poked into a ball). Even rootless floaters, spinners and rollers (which pin `hover`, `roam`, `roll` or `spin`) must be one joined body. Solid one-sided surfaces must be closed where they can be seen; use `thin: true` for petals and membranes, and `glass: true` for clear caps and jelly (`skin`'s `soft` sets how clear it is).
- **Parts ride the body they grow from.** Use the mesh brush (`src/core/mesh.js`):
  - Every soft part must call `m.flex(amount, along, phase)` with `along` running `0` at its base to `1` at its tip, or it will stay stiff while the rest moves.
  - Any part sitting on a stem or another part must share its `m.bind(flex, phase)` and start at `along` `0` (or take a soft stalk tip's `flex()` at `along` `1` when sitting on a soft stalk) so it sways, breathes, beats, flinches and rides without tearing loose or sliding. For multi-piece or hanging groups that move as one body, `ride()` in `src/parts/ride.js` sets shared motion cleanly.
  - Keep `root(point, axis, part)` accurate (`part: false` for stems, `true` for organs and leaves); `at(frame)`, `tube`, `turned` and `limbTube` set it for you.
- **Stay within the triangle and speed budget.**
  - Scale segments, tube sides and repeated parts by detail using `ctx.k(n)`, `ctx.sides(n)` and `ctx.count(n)`.
  - Hard limits from [docs/CONTRACTS.md](docs/CONTRACTS.md) and [tools/check.mjs](tools/check.mjs): under **320,000 triangles** and **600 ms** grow time at worst at `detail: 1`, and under **45,000 triangles** at `detail: 0.2`.
  - Aim well below the ceiling: keep new families **under 120,000 triangles** at `detail: 1` (and ideally under 15,000 at `detail: 0.2`) so scenes and the Studio stay snappy.
- **Deterministic and self-contained.**
  - Draw all randomness from `ctx.rng` (never `Math.random()` or the clock). Use `ctx.once(key, make)` so shared organ choices stay consistent across one plant, and `ctx.fork(label)` for sub-streams.
  - Pull colours from `ctx.pal` ramps (`stemAt`, `discAt`, `backAt`, `nubAt`, `threadAt`, `leafAt`) so every palette and planet colour scheme works.
  - Keep glow under roughly a fifth of the plant, concentrated in organs or veins so the plant still reads as its own shape at night.
- **Guard shader maths against zeros.**
  - If your change touches TSL / WebGPU shaders in [src/three/material.js](src/three/material.js) (or shared maths in [src/motion.js](src/motion.js)), guard every operation where a zero can produce `NaN` or undefined values and blank out a plant on the GPU: clamp the base of `pow()` away from zero (for example `.max(1e-4)`), guard vector normalisations and divisors against zero length (for example `.max(1e-6)` or `+ 1e-9`), and guard `atan(y, x)` when both arguments can be zero.
  - Keep [src/motion.js](src/motion.js) and [src/three/material.js](src/three/material.js) in lockstep whenever motion or touch behaviour changes.
- **Original work only.**
  - Contribute only your own original work.
  - Do not copy code, species recipes or data from other projects without a compatible open-source licence and clear attribution in [THIRD_PARTY.md](THIRD_PARTY.md).
  - Do not submit plant designs, names or characters taken from films, games, books or other artists. Every family should answer to real life, maths or physics — alien, not a joke or fan art.

## Checks before opening a pull request

Run these from the repository root before submitting (replace `<id>` with your family's `id`, or omit `--family` to check everything):

```sh
# 1. Unit and integration tests
npm test

# 2. Geometry, normals, ground contact, triangle budget (limit 320k at detail 1) and grow speed
node tools/check.mjs --family <id>

# 3. Floating pieces and visible open edges on one-sided solid surfaces
node tools/joins.mjs --family <id>

# 4. Parts slipping or drifting through their stems while breathing, throbbing, beating and swaying
node tools/tears.mjs --family <id>

# 5. Render fresh seeds to inspect and attach to your pull request
node tools/sheet.mjs --family <id> --seeds 101-108 --out out/<id>.png
```

Useful extra views with `tools/sheet.mjs` (see the top of [tools/sheet.mjs](tools/sheet.mjs) for all flags):

```sh
# Moving at night
node tools/sheet.mjs --family <id> --seed 103 --look night --times 0,1,2,3 --out out/<id>-night.png

# Close-up on a crown or join
node tools/sheet.mjs --family <id> --seed 103 --zoom 3 --target 0.5,0.85,0.5 --out out/<id>-close.png

# Touch flinch over time
node tools/sheet.mjs --family <id> --seed 103 --touch 0.5,0.7,0.5 --times 0,0.4,1,2 --out out/<id>-touch.png
```

Tip: if `tools/tears.mjs` reports a slip, pass `--explain` (`node tools/tears.mjs --family <id> --explain`) to see which vertices and motion states drifted apart.

Open every sheet you render and look closely at it before opening your PR, then attach the fresh-seeds sheet (and a night or motion sheet if relevant) in the pull request description.

## Reporting a bug

Found broken geometry, a plant that disappears in WebGPU, a crash, or something off in the Studio?

**[Open a Bug report](https://github.com/AdamJSturrock/AstrobotanyJS/issues/new?template=bug.yml)** and include:

- **What happened** (and what you expected instead).
- **The species link from the Studio:** click **Copy link** in the right-hand Editor panel and paste the URL (or tell us the `family` and `seed` if you hit it from Node or code).
- **Your browser and device** (or Node version and OS for command-line tools), plus any console errors or screenshots.

## Code style

- **Plain modern ES modules, no build step.** Everything under `src/` runs directly in Node and modern browsers without transpiling.
- **No `three.js` outside `src/three/`.** Everything else produces plain typed arrays so plants grow in Node, web workers and the browser.
- **Match existing files.** Keep code compact and readable like [src/families/netwood.js](src/families/netwood.js) and [src/core/shapes.js](src/core/shapes.js).
- **Short comments that say why.** Explain the reason behind a constraint, pivot or formula rather than narrating obvious lines of code.

## Licence

By contributing to AstrobotanyJS, you agree that your contributions will be licensed under the project's [MIT Licence](LICENSE).
