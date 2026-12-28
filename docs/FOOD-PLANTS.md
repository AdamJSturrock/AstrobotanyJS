# Plants that are food

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/food-plants.jpg" alt="Living alien plants made of dough, cheese, honey, jelly, taffy and more"></p>

24 families of the kitchen garden (habitat `kitchen`). Each is a living thing first, with a body that grows, holds, feeds, breathes or hunts, and it happens to be made of food. Each has 4 forms, dealt out by seed, so four seeds in a row are four different plants.

```js
import { grow, growFruit, fruitOf, resolve } from 'astrobotanyjs'

grow({ family: 'cheesewheel', seed: 104 })                  // the form its seed gives it
grow({ family: 'cheesewheel', seed: 104, form: 'gape' })    // the form you ask for
growFruit(fruitOf(resolve({ family: 'dumplingbud', seed: 104 })), { form: 'halves' })  // picked and cut in two
```

They came late, so no bare seed and no world's own draw lands on one: ask for them by name.

## Cut one open

<p align="center"><img src="media/food-insides.jpg" alt="Foods cut open: egg, bread, cheese, dumpling, sushi, ice cream, sausage, honeycomb, chocolate, caviar, taffy and a jam-filled ring"></p>

The insides are real relief and real rooms, not pictures. Soft ones run in their own colour; dry ones leave nothing on the board. Any larder fruit may ask for one by name (`src/parts/food-insides.js`).

## The families

| Id | Name | Forms | Inside |
| --- | --- | --- | --- |
| `noodlevine` | Noodle vines | nest, curtain, fork, worms | broth and a coil |
| `candyfloss` | Candyfloss canes | cone, orchard, helter, thunderhead | woolly chambers |
| `eggclutch` | Egg clutches | cups, nest, spiral, fried | white, yolk, a spark |
| `breadpuff` | Bread puffs | boule, sheaf, plait, buns | crumb and crust |
| `cheesewheel` | Cheese wheels | lungs, nautilus, gape, crest | caves, blue veins, lodgers |
| `dumplingbud` | Dumpling buds | throats, brooder, drift, ribs | a bright supper in broth |
| `sushireed` | Sushi reeds | reed, cones, fallen, fingers | rice round a picture |
| `popcornbush` | Popcorn bushes | bush, cob, burst, globes | foam round the hull |
| `icecreamcone` | Ice-cream cones | scoops, soft, sundae, lollies | two flavours and chips |
| `sausagegourd` | Sausage gourds | garland, coil, bunch, log | marbling, pepper, a star |
| `doughnutfungus` | Doughnut fungi | budding, hydra, worm, orbit | a room of jam |
| `pancakelichen` | Pancake lichens | pour, tongues, sails, swarm | crumb and crust |
| `marshmoss` | Marshmallow moss | grazer, toasting, anemone, larva | fine foam, a lit heart |
| `butterlily` | Butter lilies | lily, udders, siphon, swimmer | leaves of butter, salt |
| `honeytap` | Honey taps | pots, sundew, skep, heart | six-sided rooms, all full |
| `chocolatebark` | Chocolate bark | pangolin, moult, plume, spout | shell, ganache, caramel |
| `aspicmould` | Jelly moulds | medusa, hoop, limpets, gut | small worlds in jelly |
| `pretzelroot` | Pretzel roots | knot, octopus, grasp, strider | crumb and crust |
| `sherbetgeyser` | Sherbet geysers | vents, puffer, back, crowns | layers of flavour |
| `caviargrape` | Caviar grapes | brood, throats, cascade, watchers | glass eggs |
| `taffyrope` | Taffy ropes | tug, suckers, moths, tongues | a picture all the way through |
| `wafflecomb` | Waffle combs | ray, worm, horns, sail | crumb and crust |
| `meringuepeak` | Meringue peaks | wisps, jaws, ridge, urchin | crisp foam round a berry |
| `sodabulb` | Soda bulbs | lungs, traps, drift, larva | soda on its way up |

## In the pantry

Every one is in the pantry with its own taste, texture, scent and warmth, safe to eat raw.

```js
import { itemsWhere } from 'astrobotanyjs'
itemsWhere({ habitat: 'kitchen' })
```

## Add one

`food(id, name, build, forms, bears, { ... })` in `src/families/food.js` sets what they share. The food is made with `src/parts/food-kit.js` (cut faces, crusts, noodles, sprinkles, steam), and the creature with `src/parts/food-live.js`: merged bodies with a hide, ribbed throats, curling arms, legs, eyes, sails and tethers. In grey outline it must read as something alive, never as a dish on a stand. Then follow [Add a family](ADD-A-FAMILY.md).
