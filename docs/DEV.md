# Development & Verification Guide

[← README](../README.md) · [All docs](README.md)

## Setup

Install dev dependencies (`esbuild`, `three`, and `playwright-core`):

```sh
npm install
```

The browser smoke test uses the locally installed Google Chrome with WebGPU (`playwright-core` does not download its own Chromium browser).

## Running tests and offline checks

```sh
# All unit & integration tests (includes test/stacking.test.mjs)
npm test

# Stacking stress test alone (200 stacked basic + hybrid genomes across all 10 dial groups)
node --test test/stacking.test.mjs

# Geometry, joins and motion checks
node tools/check.mjs
node tools/joins.mjs
node tools/tears.mjs
```

On GitHub, [.github/workflows/test.yml](../.github/workflows/test.yml) runs every test on Node 22 and 24 for each push to main and each pull request. The two slowest files, `grow` and `stacking`, get a machine each; all the others share one, and a new test file joins them by itself.

Seven tests are marked `todo`: they report known gaps (loose pieces in some mixes of dials, and in some young or seasonal plants) without failing the run.

## Looking at plants without a browser

`tools/sheet.mjs` draws plants on the CPU, with shadows, light through tissue and glow, so you can judge them anywhere:

```sh
node tools/sheet.mjs --family netwood --seeds 1-8 --out out/netwood.png      # eight species
node tools/sheet.mjs --family skybell --seed 3 --look night --times 0,1,2,3 --out out/move.png
```

`tools/review.mjs` scores families: four seeds, three moments of idle motion and one touch each, numbers, contact sheets, and a list of the weakest. The scores so far, all by eye, are in [docs/REVIEW.json](REVIEW.json):

```sh
node tools/review.mjs --families netwood,skybell --work out/review --sheets out/review      # measure and draw
node tools/review.mjs --report 1 --work out/review --notes out/notes.txt --out out/review    # merge your scores in
```

`tools/sprout-strips.mjs` draws film strips from seed to grown plant the same way, one row a family. `tools/sprout-page.py` plays the seed page in Chrome and photographs or films it.

## The docs

The README is the overview. Depth goes in `docs/`, and [docs/README.md](README.md) lists every file there. A new feature needs a row in the README's table and a section in [FEATURES.md](FEATURES.md). `node --test test/docs.test.mjs` checks that every link and heading exists, that links to the live site match a page the site build makes, and that no doc is missing from the list.

## Checking the npm package

```sh
npm run pack-check
```

It packs the library, installs the tarball in an empty folder and runs every JavaScript block of README.md, AGENTS.md, docs/GETTING-STARTED.md, docs/GAMES.md and docs/EXPORT.md there. npm runs it before a publish too. For a new version, change it in `package.json` and `package-lock.json` and give it a heading in [CHANGELOG.md](../CHANGELOG.md).

## Building and serving the Studio locally

```sh
# Live dev server (no build step)
npm run dev

# Build the bundled static site into out/site/
node tools/site.mjs
```

The live site follows `main`: every push that passes the tests is published by itself.

### How the built site loads plants

The library is about 1.6 MB zipped, nearly all of it the code that shapes each family, and a visit shows a few families. So `tools/split.mjs` cuts it up while the site is built. The dev server, node and bundlers still import everything, and `grow()` is unchanged.

- `studio/grow-<hash>/table.js` holds what every family is (names, genes, words, which file has its code), for the page and the workers.
- `core.js` holds what every plant uses, and `studio/load-split.js`, which fetches the rest.
- One file for each file in `src/families`, one for each file of fruit bodies, and a few shared ones. A worker fetches them when a plant first needs them.

Which files a plant needs is guessed from its genome, but the guess only saves time. Code that is not here yet is a stand-in that notes it was asked for; the plant is then thrown away, the file fetched, and the plant grown again from the start. So a plant is never missing a part. A fetch is tried four times, then the Studio says the plant did not load and the badge under its name tries again.

A new family, part or file needs nothing here: the build runs the library once and reads the registries. It stops with a message when it meets something it cannot split, such as a family with a function other than `build`. Two rules keep that working: register parts in `FORMS`, `STEMS`, `COVERS`, `GROWTHS`, `ROOTS` or `ORGANS`, and do not copy one out of its registry while a file loads. Page code that calls `grow()` itself goes inside `growing()` from `studio/load.js`. `node --test test/split.test.mjs` compares about 120 families, and hybrids, grafts, epibionts and fruit, byte for byte with the whole library.

## Headless WebGPU browser smoke test

`tools/smoke.mjs` builds the static site (`node tools/site.mjs`), serves it on a local ephemeral port, launches headless Chrome with WebGPU enabled, opens the Review wall for **every registered family** plus **20 hybrids** (spliced chimeras, grammar plants, and named species), waits until every plant has finished growing, and compares per-card pixels against an empty shelf to catch:

- Any plant that fails to grow or draws nothing (for example, a GPU `NaN` blanking a whole plant)
- Any browser `console.error` or uncaught `pageerror`

Always hold the machine's GPU slot via `heavy` when running the smoke test:

```sh
~/.local/bin/heavy run astro-smoke gpu -- node tools/smoke.mjs
```

### Useful flags

```sh
# Reuse an already-built out/site/ directory
~/.local/bin/heavy run astro-smoke gpu -- node tools/smoke.mjs --no-build

# Check more hybrids or override Chrome path
~/.local/bin/heavy run astro-smoke gpu -- node tools/smoke.mjs --hybrids 32 --chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

# Run with a visible window when debugging a blank card
~/.local/bin/heavy run astro-smoke gpu -- node tools/smoke.mjs --headed
```
