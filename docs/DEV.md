# Development & Verification Guide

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

## Building and serving the Studio locally

```sh
# Live dev server (no build step)
npm run dev

# Build the bundled static site into out/site/
node tools/site.mjs
```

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
