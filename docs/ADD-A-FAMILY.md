# Add a family

[← README](../README.md) · [All docs](README.md)

A family is one kind of plant. It says which parts it may use, the range of each dial, where it lives and how it behaves. The seed picks from those, so one family gives endless species.

No code? Share the idea in a [plant idea issue](https://github.com/AdamJSturrock/AstrobotanyJS/issues/new?template=plant-idea.yml) instead.

## 1. Get a copy

```sh
git clone https://github.com/AdamJSturrock/AstrobotanyJS.git
cd AstrobotanyJS && npm install
npm run dev     # the Studio on http://localhost:5190
```

## 2. Write a small one

Make `src/families/myplant.js`:

```js
import { defineFamily } from './registry.js'

defineFamily({
  id: 'myplant', late: true, name: 'My plants', habitat: 'meadow', echo: 'thistles',
  about: 'Forking stems with a bunch of small flowers at every tip.',
  height: [0.6, 1.4],                       // metres
  form: { vase: 1 },                        // the skeleton
  stem: { smooth: 2, jointed: 1 },          // smooth twice as often as jointed
  cover: { bare: 2, spines: 1 },            // what grows along the stems
  tip: { blossom: 1 },                      // what sits at the ends
  genes: { arms: [2, 4], spread: [0.4, 0.8], wander: [0.2, 0.5], tipSize: [1.4, 2] },
  nouns: ['thistle', 'torch'],              // for its common names
})
```

Then add one line to `src/families/index.js`:

```js
import './myplant.js'
```

Now it is in the library and in the Studio.

Before you send it, also add it to `src/earth/tags.js`, which says what it answers to on Earth. A test checks that every family is there.

- `late: true` keeps old seeds and shared links growing the plants they always did. Your family then grows when asked for by name.
- `echo` is the Earth plant it answers to.
- The parts to choose from are listed under [Registries](CONTRACTS.md#registries).

## 3. Look at it

```sh
node tools/sheet.mjs --family myplant --seeds 1-8 --out out/myplant.png
```

This draws eight species into one picture without a browser. Look for eight different outlines, not one plant in eight colours.

## 4. Make it its own

The example only mixes parts that exist. A good family brings new anatomy: a new skeleton, stem or head, or its own `build`. [How AstrobotanyJS is put together](CONTRACTS.md) explains the mesh brush, movement, touch, ageing and the art rules.

## 5. Check it and send it

[CONTRIBUTING.md](../CONTRIBUTING.md#checks-before-opening-a-pull-request) lists the checks to run, the limits on triangles and time, and [what makes a family good here](../CONTRIBUTING.md#what-makes-a-family-good-here).
