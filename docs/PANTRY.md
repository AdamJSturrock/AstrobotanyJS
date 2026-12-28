# The pantry

[Back to the README](../README.md)

Every plant gives something: a fruit, a vegetable, a nut, a root, an egg, a seed, a leaf, a flower, its sap. The pantry is one list of all of it. The fruit in the list is the very thing that hangs on its plant, grown from the same family and the same seed, so a plant, its fruit on the bench and the same fruit in a game always match.

![Things out of the pantry](media/pantry.webp)

```js
import { itemsOf, itemOf, plantOf, itemsWhere, randomItem } from './src/pantry/index.js'
import { growItem } from './src/pantry/grow.js'

itemsOf({ family: 'vegtomato', seed: 4 })            // what this plant gives, its main thing first
const item = itemOf('vegtomato/fruit/4')             // one thing, from its id
plantOf(item)                                        // and the plant it came from

itemsWhere({ kind: 'spice', taste: 'hum', limit: 20 })   // one item from each kind of plant that fits
randomItem({ seed: 7, kind: ['fruit', 'egg'] })          // any plant's; the same seed gives the same thing

growItem(item, { detail: 0.4, cuts: [[1, 0, 0, 0]] })    // mesh data, cut in half
```

`index.js` is words only: no meshes and no three.js. `grow.js` brings the cutting engine, so call it in a worker.

## From a thing to a dish, and back

A [dish](KITCHEN.md) is made of things from here, so the way runs both ways.

```js
import { dishesFor, resolveDish } from './src/kitchen/index.js'

dishesFor('bloodmango/fruit/7')                                     // [{ form: 'heart', name, course, slot }, ...]
const dish = resolveDish({ form: 'heart', seed: 4, from: ['bloodmango/fruit/7'] })
Object.values(dish.slots).map(itemOf).map(plantOf)                  // every plant in it
```

About six plants in ten go into some dish. Only what a plant bears is cooked so far (not its leaf or sap), and never anything that stays poisonous when cooked. On the page: *Goes into* on a thing's card, and *Start from a dish*, which lays out what the dish is made of on the table. Links: `#d=heart/4` and `#d=heart/4&with=bloodmango/fruit/7`.

## Asking for things

`itemsWhere` and `randomItem` take the same filters. Leave them all out for the whole pantry.

| Filter | Takes |
|---|---|
| `kind` | fruit, vegetable, seed, egg, herb, spice, grain, nut, mushroom, root, leaf, flower, sap, crystal, meat |
| `taste` | sweet, sour, salt, bitter, umami, hum, glint, echo |
| `texture` | crisp, juicy, gooey, stringy, crumbly, elastic, brittle, foamy, molten, creamy, waxy, jelly, grainy, layered, popping, silky |
| `colour` | a colour word |
| `organ` | fruit, seed, leaf, flower, sap |
| `family`, `habitat` | ids |
| `world` | a planet by name, or a planet of your own |
| `rarity` | a name for exactly that one, a number for at least that tier (0 common to 5 mythic) |
| `safe` | `true` for what can be eaten raw |
| `text` | words to look for in the name |
| `limit` | the most to return (`itemsWhere` only) |

The first look through the whole pantry works out about three thousand things and can take a second or more on a phone. On a page, use `itemsEach(filter)`: it gives them one at a time, and `undefined` for each that does not fit, so you can stop for a frame whenever you like.

A list means any of them will do: `kind: ['herb', 'spice']`.

Three of the tastes are not from here. *Hum* is felt in the teeth like a low note. *Glint* is cold and bright as light on water. *Echo* comes back a minute later.

## What an item says

Plain JSON, so it can be saved and sent.

| Field | What it is |
|---|---|
| `id` | `family/organ/seed`. It ends in `*` when the plant was tuned or bred |
| `name`, `noun`, `kind`, `organ` | what to call it and where it sits in the list |
| `family`, `seed` | its plant |
| `plant` | the whole plant, only when it was tuned or bred. Keep the item then, not only its id |
| `taste`, `tastes` | eight numbers from 0 to 1, and the main ones as words |
| `texture`, `scent`, `heat`, `glow` | heat runs from -1 (cold) to 1, glow from 0 to 1 |
| `colour`, `colours` | a word, and hex colours for skin, flesh, juice and glow |
| `rarity` | `{ tier, name }` |
| `poison`, `safe` | 0 to 1, and `raw`, `cooked` or `never` |
| `cutting`, `cooking` | what a blade and what heat do to it, a sentence each |
| `inside`, `body`, `liquid` | what a fruit holds, what sort of seed it is, which liquid a sap is. Only where they apply |
| `bleeds` | the liquid that runs out when it is cut, or `juice` |

`tasteLine(item)` turns it into one line for a card or a menu. `TEXTURES[item.texture]` says how hard, wet and stretchy it is.

## A family with its own idea

Most of this is worked out from the plant. A family can say otherwise, one field or all of them:

```js
defineFamily({ id: 'mine', /* ... */ pantry: { kind: 'spice', noun: 'Bark', taste: { hum: 1 }, texture: 'brittle', scent: 'rain on iron' } })
```

## Where it is used

- **[/pantry/](https://adamjsturrock.github.io/AstrobotanyJS/pantry/)**: browse everything, cut it, and go from a thing to its plant and back
- **The Studio**: Shape, then Pantry, shows what the plant on screen gives
- **[Pith & Fury](https://adamjsturrock.github.io/AstrobotanyJS/ninja/)**: things from any plant turn up among the fruit, a new crop every game
