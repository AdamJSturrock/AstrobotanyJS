# The slow knife

[← README](../README.md) · [Docs](README.md)

One thing on a board, close up, and a slow blade. Draw a finger down and the matter answers: it dents before it gives, curls, snaps, strings, pours, shivers or crumbles. [Try it](https://adamjsturrock.github.io/AstrobotanyJS/cut/).

![Six matters under the knife: soap that curls, honeycomb with strings, glass over a molten core, jelly with small fruit hung in it, kinetic sand, and chocolate over a blue liquid](media/knife.jpg)

```js
import { createCutting } from 'astrobotanyjs/three/knife'

const c = createCutting({ matter: 'honeycomb', seed: 1 })
scene.add(c.group); scene.environment = c.environment(renderer)
c.press(0.4)        // the hand wants the edge 0.4 m over the board; null lets go
c.update(dt)        // once a frame
c.auto = true       // cuts by itself
c.on('give', ({ force }) => {})
```

## Real things

Anything in [the pantry](https://adamjsturrock.github.io/AstrobotanyJS/pantry/) can lie on the board: its own shape, its own inside, true slices.

![Twelve real things under the knife: caviar, soda, honey, a dumpling, a scoop, sherbet and more, each with its own inside](media/knife-things.jpg)

```js
import { itemOf } from 'astrobotanyjs'
await c.set(itemOf('vegtomato/fruit/4'))      // or c.set('taffy'), one of FOODS
const c2 = createCutting({ matter: item, grow })   // grow(job): one job of src/parts/harvest-call.js, best in a worker
```

- **Links.** `/cut/?i=family/organ/seed` opens one thing, `?surprise` any thing, `?matter=taffy` a food. The pantry's card has "Cut it slowly", and the page has "Cook with your 3 slices".
- **A slice ahead.** `layThing()` in `src/three/knife-thing.js` turns the thing so that the knife crosses its length and cuts the next slice while you are still in this one. If it is late, the edge waits over the skin.
- **How it answers.** `wayOf(item)` in `src/knife/foods.js`: 21 foods have a way of their own (marshmallow sinks, taffy stretches, caviar pops, sherbet fizzes, a scoop curls, a waffle snaps in two). Everything else answers by what it is and how it feels, in 11 ways: crisp, juicy, stringy, crumbly, molten, waxy, grainy, silky, crystal, husk, leaf.
- **A way** is a line of data: `answer`, `ends`, `breaks` (into how many pieces a slice goes when it lands), `close` (what the fresh face shows near by), `crumbs`, `strings`, `flow` and `sound`.
- **Weight.** A quick hand is heavier: it dents less, sinks harder, throws more crumbs and is louder. `blade.quick` is how quick.
- **A budget.** A thing and the slices that lie about stay under 58,000 triangles together (`budget`). What is finer is simplified as it is cut, by `lighten()`, so the caviar and the aspic fit too.

## Your own slices

Drag sideways to slide the thing along under the blade, or do it with a second finger while the first holds the knife. A thread of light shows where the edge will land. The arrow keys do it too.

```js
c.slide(0.1)     // 0.1 m to the right: the next slice gets thicker. false while the edge is in it
c.picks, c.even  // how thick the slices were that a hand chose, and how even: 0 to 100, null for fewer than three
c.shelves = true // when all is cut, its slices stand together until c.again() or c.set()
c.turn(0.3, -1)  // turns them, and closes them up into the whole thing
```

The page says the evenness once, at the end, and only if you chose at least three. A slice as thick as it goes does not count.

## Slices go to the kitchen

The link carries what you cut: which thing, across which side, and where the knife went. The [kitchen](KITCHEN.md) grows the thing again and cuts it at those very places, so the dish holds the same slices. They fall in from above.

```js
import { cutText, planesOf, readCut } from 'astrobotanyjs/knife/slices'
c.tale                                        // { item: 'honeytap/fruit/101', axis: 'y', at: [0.0988, 0.0818, 0.0649] }, metres of the thing
cutText(c.tale)                               // 'y.9876.8182.6488', for a link: /kitchen/?from=honeytap/fruit/101&cut=y.9876.8182.6488
growItem(item, { cuts: planesOf(c.tale, 1) }) // the second slice again, anywhere
```

## How it works

- **The cut is true.** `bodyOf({ shape, long, high, deep })` in `src/knife/body.js` is a loaf whose section is one closed line. `slab(x0, x1)` is the exact solid between two places and `shards(x0, x1, n, rng)` is that slab in pieces. Two slabs always add up to the whole.
- **The contact is a small sum.** `createBlade(answer)` in `src/knife/blade.js` has no drawing in it. `press(y)` and `step(dt)` give the dent, the depth, the force, two springs, and events: `touch`, `give`, `slip`, `layer`, `grain`, `through`, `lift`. The same hand gives the same cut.
- **The bending is in the shader.** A slice leans away, rolls up or shivers there, so it costs nothing to move.
- **The inside is painted in depth.** A paint in `src/three/knife-paint.js` is asked about a point of the uncut loaf, so pieces always match, and it may look on past the surface: down a honey cell, through seven skins of glass to the core.
- **The sound comes from the matter.** `createCutSound()` in `src/knife/sound.js` makes it in code. It is off until a press calls `start()`.

## Matters

`MATTERS` in `src/knife/matters.js` holds thirty that are made up whole, body and all. The page opens with six; `?all` shows the rest, which are still being worked on.

| | |
| --- | --- |
| `answer` | `dent`, `keep`, `drag`, `slip`, `layers`, `lean`, `curl`, `spring`, `damp`, `heal`: see `ANSWER` in `blade.js` |
| `ends` | What a free slice does: `fall`, `roll`, `shatter`, `crumble`, `flop`, `drift`, `close` |
| `crumbs`, `strings`, `flow` | What comes off, what holds on, what runs out |

`matterOf({ texture, inside, kind, id })` picks the matter of any thing by rule: its texture words first, then what lives inside it, then its kind. For a real thing use `matterFor(item)`, which is `thingFor(item)`: its way of answering, in its own colours and name.

## On a phone

One finger is the knife. The camera leans in as the edge bites, and time slows for the last of the way. Where the phone allows it, a small tap in the hand says when the skin gives, when a layer goes and when the edge is through. The page holds fifty frames a second with the [governor](GAMES.md): pixels go first, then every other shadow, then the glow. `?stats` writes the numbers along the foot, `?step=1..5` keeps one step. `few: true` makes lighter meshes, `?webgl` draws with WebGL2, `?bloom=0` leaves the glow out.
