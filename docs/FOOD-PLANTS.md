# Plants that are food

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/food-plants.jpg" alt="Alien plants that grow noodles, candyfloss, eggs, bread, cheese and more"></p>

12 families of the kitchen garden (habitat `kitchen`). Each grows food for a reason of its own: to be carried off, to keep, to catch the sun. Each has 4 forms, dealt out by seed, so four seeds in a row are four different plants.

```js
import { grow, growFruit, fruitOf, resolve } from 'astrobotanyjs'

grow({ family: 'cheesewheel', seed: 104 })                  // the form its seed gives it
grow({ family: 'cheesewheel', seed: 104, form: 'wedges' })  // the form you ask for
growFruit(fruitOf(resolve({ family: 'dumplingbud', seed: 104 })), { form: 'halves' })  // picked and cut in two
```

They came late, so no bare seed and no world's own draw lands on one: ask for them by name.

## Cut one open

<p align="center"><img src="media/food-insides.jpg" alt="The twelve foods cut open: egg, bread, cheese, dumpling, sushi, popcorn, ice cream, sausage, doughnut, pancake, noodles and floss"></p>

The insides are real relief and real rooms, not pictures. Soft ones run in their own colour; dry ones leave nothing on the board. Any larder fruit may ask for one by name (`src/parts/food-insides.js`).

## The families

| Id | Name | Forms | Inside |
| --- | --- | --- | --- |
| `noodlevine` | Noodle vines | nest, curtain, fork, worms | broth and a coil |
| `candyfloss` | Candyfloss canes | cone, orchard, helter, thunderhead | woolly chambers |
| `eggclutch` | Egg clutches | cups, nest, spiral, fried | white, yolk, a spark |
| `breadpuff` | Bread puffs | boule, sheaf, plait, buns | crumb and crust |
| `cheesewheel` | Cheese wheels | tower, shelves, gate, wedges | caves, blue veins, lodgers |
| `dumplingbud` | Dumpling buds | steamer, stalks, crescents, lanterns | a bright supper in broth |
| `sushireed` | Sushi reeds | reed, cones, fallen, fingers | rice round a picture |
| `popcornbush` | Popcorn bushes | bush, cob, burst, globes | foam round the hull |
| `icecreamcone` | Ice-cream cones | scoops, soft, sundae, lollies | two flavours and chips |
| `sausagegourd` | Sausage gourds | garland, coil, bunch, log | marbling, pepper, a star |
| `doughnutfungus` | Doughnut fungi | stake, boughs, hoop, brackets | a room of jam |
| `pancakelichen` | Pancake lichens | stack, crepes, steps, scrolls | crumb and crust |

## In the pantry

Every one is in the pantry with its own taste, texture, scent and warmth, safe to eat raw.

```js
import { itemsWhere } from 'astrobotanyjs'
itemsWhere({ habitat: 'kitchen' })
```

## Add one

`food(id, name, build, forms, bears, { ... })` in `src/families/food.js` sets what they share. Bodies are made with `src/parts/food-kit.js`: rounds and wheels that show a cut face, crusts, noodles, sprinkles, steam. Then follow [Add a family](ADD-A-FAMILY.md).
