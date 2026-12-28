# The slow knife

[← README](../README.md) · [Docs](README.md)

One thing on a board, close up, and a slow blade. Draw a finger down and the matter answers: it dents before it gives, curls, snaps, strings, pours, shivers or crumbles. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/cut/).

![Six matters under the knife: soap that curls, honeycomb with strings, glass over a molten core, jelly with creatures in it, kinetic sand, and chocolate over a blue liquid](media/knife.jpg)

```js
import { createCutting } from 'astrobotanyjs/src/three/knife.js'

const c = createCutting({ matter: 'honeycomb', seed: 1 })
scene.add(c.group); scene.environment = c.environment(renderer)
c.press(0.4)        // the hand wants the edge 0.4 m over the board; null lets go
c.update(dt)        // once a frame
c.auto = true       // cuts by itself
c.on('give', ({ force }) => {})
```

## How it works

- **The cut is true.** `bodyOf({ shape, long, high, deep })` in `src/knife/body.js` is a loaf whose section is one closed line. `slab(x0, x1)` is the exact solid between two places and `shards(x0, x1, n, rng)` is that slab in pieces. Two slabs always add up to the whole.
- **The contact is a small sum.** `createBlade(answer)` in `src/knife/blade.js` has no drawing in it. `press(y)` and `step(dt)` give the dent, the depth, the force, two springs, and events: `touch`, `give`, `slip`, `layer`, `grain`, `through`, `lift`. The same hand gives the same cut.
- **The bending is in the shader.** A slice leans away, rolls up or shivers there, so it costs nothing to move.
- **The inside is painted in depth.** A paint in `src/three/knife-paint.js` is asked about a point of the uncut loaf, so pieces always match, and it may look on past the surface: down a honey cell, through seven skins of glass to the core.
- **The sound comes from the matter.** `createCutSound()` in `src/knife/sound.js` makes it in code. It is off until a press calls `start()`.

## Matters

`MATTERS` in `src/knife/matters.js` holds thirty. The page opens with six; `?all` shows the rest, which are still being worked on.

| | |
| --- | --- |
| `answer` | `dent`, `keep`, `drag`, `slip`, `layers`, `lean`, `curl`, `spring`, `damp`, `heal`: see `ANSWER` in `blade.js` |
| `ends` | What a free slice does: `fall`, `roll`, `shatter`, `crumble`, `flop`, `drift`, `close` |
| `crumbs`, `strings`, `flow` | What comes off, what holds on, what runs out |

`matterOf({ texture, inside, kind, id })` picks the matter of any thing by rule: its texture words first, then what lives inside it, then its kind. `matterFor(item)` gives a whole matter in a pantry item's own name and colours, ready for `createCutting({ matter })`; the page does the same with `?item=vegtomato/fruit/4`.

## On a phone

`few: true` makes lighter meshes. The page lowers its own resolution when frames are late. `?webgl` draws with WebGL2, `?bloom=0` leaves the glow out.
