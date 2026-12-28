# Plants that are food

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/food-plants.jpg" alt="Living alien plants made of dough, cheese, honey, jelly, taffy and more"></p>

24 families of the kitchen garden (habitat `kitchen`). Each is a plant of another world first: rooted or tethered, with throats, lungs, valves and pods, on a body plan no plant or animal of ours has. It happens to be made of food. Each has 4 forms, dealt out by seed, so four seeds in a row are four different plants.

```js
import { grow, growFruit, fruitOf, resolve } from 'astrobotanyjs'

grow({ family: 'cheesewheel', seed: 104 })                  // the form its seed gives it
grow({ family: 'cheesewheel', seed: 104, form: 'bloom' })    // the form you ask for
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
| `cheesewheel` | Cheese wheels | lungs, sponge, bloom, helix | caves, blue veins, lodgers |
| `dumplingbud` | Dumpling buds | throats, clones, drift, ribs | a bright supper in broth |
| `sushireed` | Sushi reeds | reed, cones, fallen, fingers | rice round a picture |
| `popcornbush` | Popcorn bushes | bush, cob, burst, globes | foam round the hull |
| `icecreamcone` | Ice-cream cones | scoops, soft, sundae, lollies | two flavours and chips |
| `sausagegourd` | Sausage gourds | garland, coil, bunch, log | marbling, pepper, a star |
| `doughnutfungus` | Doughnut fungi | budding, hydra, dome, orbit | a room of jam |
| `pancakelichen` | Pancake lichens | pour, tongues, rose, swarm | crumb and crust |
| `marshmoss` | Marshmallow moss | pod, toasting, anemone, lattice | fine foam, a lit heart |
| `butterlily` | Butter lilies | lily, umbel, augers, scrolls | leaves of butter, salt |
| `honeytap` | Honey taps | pumps, sundew, skep, heart | six-sided rooms, all full |
| `chocolatebark` | Chocolate bark | cone, husk, plume, spout | shell, ganache, caramel |
| `aspicmould` | Jelly moulds | bell, hoop, limpets, gut | small worlds in jelly |
| `pretzelroot` | Pretzel roots | knot, basket, grasp, rosette | crumb and crust |
| `sherbetgeyser` | Sherbet geysers | vents, puffball, hill, crowns | layers of flavour |
| `caviargrape` | Caviar grapes | cage, throats, cascade, watchers | glass eggs |
| `taffyrope` | Taffy ropes | harp, suckers, twists, tongues | a picture all the way through |
| `wafflecomb` | Waffle combs | fans, vases, horns, ramp | crumb and crust |
| `meringuepeak` | Meringue peaks | wisps, crown, disc, burst | crisp foam round a berry |
| `sodabulb` | Soda bulbs | lungs, traps, drift, coral | soda on its way up |

## In the pantry

Every one is in the pantry with its own taste, texture, scent and warmth, safe to eat raw.

```js
import { itemsWhere } from 'astrobotanyjs'
itemsWhere({ habitat: 'kitchen' })
```

## Add one

`food(id, name, build, forms, bears, { ... })` in `src/families/food.js` sets what they share. The food is made with `src/parts/food-kit.js` (cut faces, crusts, noodles, sprinkles, steam), and the plant with `src/parts/food-live.js`: merged bodies with a hide, stalks and roots, ribbed throats, curling arms, buds, sheets and tethers. In grey outline it must read as a living plant: never a dish on a stand, and never an animal (no head end, no legs, no face). Then follow [Add a family](ADD-A-FAMILY.md).
