# What comes with a plant into which file

[← README](../README.md) · [All docs](README.md)

Made by `node tools/exports-table.mjs` from `src/features.js`; do not edit it by hand. `test/exports-matrix.test.mjs` exports sample plants with every feature on and off in every format, reads the files back (three.js's GLTFLoader, FBXLoader, OBJLoader, USDZLoader, PLYLoader and STLLoader) and checks each word below.

- **yes**: the file holds it as itself.
- **baked**: turned into something the format has.
- **data**: in `plant.json` (in GLB and glTF also in the file's own extras), for your game to act on.
- **no**: that format cannot hold it. Switching it on changes nothing in the file.

| Feature | GLB | glTF | FBX | OBJ | USDZ | PLY | STL | LOD bundle | Engine kit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Look** | | | | | | | | | |
| Glow (`glow`) | yes | yes | yes | yes | yes | baked (1) | no (2) | yes | yes |
| See-through parts (`glass`) | yes | yes | yes | yes | yes | no (3) | no (2) | yes | yes |
| Pearly sheen (`pearl`) | baked (4) | baked (4) | baked (5) | baked (5) | baked (6) | no (3) | no (2) | baked (6) | baked (4) |
| Rich materials (`finish`) | yes | yes | no (7) | no (7) | baked (8) | no (3) | no (2) | yes | yes |
| Painted textures (`textures`) | yes | yes | yes | yes | no (9) | no (3) | no (2) | yes | yes |
| Fine surfaces (`surface`) | baked (10) | baked (10) | baked (10) | baked (10) | no (11) | no (3) | no (2) | baked (10) | baked (10) |
| Fine relief (`relief`) | yes | yes | yes | yes | no (11) | no (3) | no (2) | yes | yes |
| Hologram (`hologram`) | baked (12) | baked (12) | baked (12) | baked (12) | baked (12) | baked (13) | baked (14) | baked (12) | baked (12) |
| **Movement** | | | | | | | | | |
<<<<<<< HEAD
| Wind and breath (`wind`) | yes | yes | yes (15) | no (16) | no (16) | no (16) | no (16) | yes | yes |
| Bones (`bones`) | yes | yes | yes | no (16) | no (16) | no (16) | no (16) | yes | yes |
| Growing (`grow`) | yes | yes | yes | no (16) | no (16) | no (16) | no (16) | yes | yes |
| Opening (`open`) | yes | yes | yes | no (16) | no (16) | no (16) | no (16) | yes | yes |
| Fourth dimension (`fourth`) | baked (17) | baked (17) | baked (18) | baked (18) | baked (18) | baked (18) | baked (18) | baked (17) | baked (17) |
| Touch (`touch`) | yes | yes | yes | no (16) | no (16) | no (16) | no (16) | yes | yes |
| **For your game** | | | | | | | | | |
| Collision shapes (`colliders`) | data | data | data | data | data | data | data | data | data |
| Lighter copies (`lods`) | no (19) | no (19) | no (19) | no (19) | no (20) | no (20) | no (20) | yes | yes |
| Light cards (`cards`) | yes (21) | yes (21) | yes (21) | yes (21) | no (22) | no (3) | no (2) | yes (23) | yes (24) |
| Saw cuts (`saw`) | data | data | data | data | data | data | data | data | data |
| Voice (`voice`) | yes (25) | yes (25) | yes (25) | yes (25) | yes (25) | yes (25) | yes (25) | yes | yes |
| Its seed (`seed`) | yes | yes | yes | yes | yes | no (26) | no (26) | yes (27) | yes |
| Effects (`effects`) | data | data | data | data | data | data | data | data | data |
| Behaviour (`behaviours`) | data | data | data | data | data | data | data | data | data |
| Pickable parts (`harvest`) | yes | yes | yes | yes | yes | baked (28) | baked (28) | yes (27) | yes |
| **Pictures** | | | | | | | | | |
| Far-away pictures (`impostor`) | yes (29) | yes (29) | yes (29) | yes (29) | yes (29) | yes (29) | yes (29) | yes | yes |
=======
| Wind and breath (`wind`) | yes | yes | yes (14) | no (15) | no (15) | no (15) | no (15) | yes | yes |
| Bones (`bones`) | yes | yes | yes | no (15) | no (15) | no (15) | no (15) | yes | yes |
| Growing (`grow`) | yes | yes | yes | no (15) | no (15) | no (15) | no (15) | yes | yes |
| Opening (`open`) | yes | yes | yes | no (15) | no (15) | no (15) | no (15) | yes | yes |
| Fourth dimension (`fourth`) | baked (16) | baked (16) | baked (17) | baked (17) | baked (17) | baked (17) | baked (17) | baked (16) | baked (16) |
| Touch (`touch`) | yes | yes | yes | no (15) | no (15) | no (15) | no (15) | yes | yes |
| **For your game** | | | | | | | | | |
| Collision shapes (`colliders`) | data | data | data | data | data | data | data | data | data |
| Lighter copies (`lods`) | no (18) | no (18) | no (18) | no (18) | no (19) | no (19) | no (19) | yes | yes |
| Light cards (`cards`) | yes (20) | yes (20) | yes (20) | yes (20) | no (21) | no (3) | no (2) | yes (22) | yes (23) |
| Saw cuts (`saw`) | data | data | data | data | data | data | data | data | data |
| Voice (`voice`) | yes (24) | yes (24) | yes (24) | yes (24) | yes (24) | yes (24) | yes (24) | yes | yes |
| Its seed (`seed`) | yes | yes | yes | yes | yes | no (25) | no (25) | yes (26) | yes |
| Burnt, frozen or ill (`afflict`) | baked (27) | baked (27) | baked (27) | baked (27) | baked (27) | baked (27) | baked (28) | baked (27) | baked (27) |
| Effects (`effects`) | data | data | data | data | data | data | data | data | data |
| Behaviour (`behaviours`) | data | data | data | data | data | data | data | data | data |
| Pickable parts (`harvest`) | yes | yes | yes | yes | yes | baked (29) | baked (29) | yes (26) | yes |
| **Pictures** | | | | | | | | | |
| Far-away pictures (`impostor`) | yes (30) | yes (30) | yes (30) | yes (30) | yes (30) | yes (30) | yes (30) | yes | yes |
>>>>>>> main

1. The light is added to its colours.
2. It holds only the shape.
3. The shape and one colour a point are all it holds.
4. A metal sheen; Rich materials makes it real.
5. A metal sheen in the ORM picture and the material.
6. A metal sheen.
7. Its materials are too old for this.
8. Only the wet shine.
9. Its colours come as up to 12 plain materials.
<<<<<<< HEAD
10. In its painted textures.
11. It has no textures here.
12. Colour, light and see-through; blocks, sheets and rods as real shapes. What moves or follows the eye is lost.
13. Its colours and shapes.
14. Only the looks that are shapes: blocks, sheets, rods, panes.
15. As bones, so switch those on too.
16. A still model.
17. The plant as it looks at that moment; a plant that keeps turning does so in its movement loop.
18. The plant as it looks at that moment.
19. One file holds one level: take the LOD bundle.
20. One file holds one level.
21. The whole file is the card copy.
22. Its pictures need a graphics program to write.
23. As the last level.
24. As the last level, or a file of its own.
25. As sound files beside the file, in a zip.
26. It holds one mesh.
27. On the finest level.
28. They stay in the one mesh, with a list beside it.
29. As pictures beside the file, in a zip.
=======
10. It has no textures here.
11. Colour, light and see-through; blocks, sheets and rods as real shapes. What moves or follows the eye is lost.
12. Its colours and shapes.
13. Only the looks that are shapes: blocks, sheets, rods, panes.
14. As bones, so switch those on too.
15. A still model.
16. The plant as it looks at that moment; a plant that keeps turning does so in its movement loop.
17. The plant as it looks at that moment.
18. One file holds one level: take the LOD bundle.
19. One file holds one level.
20. The whole file is the card copy.
21. Its pictures need a graphics program to write.
22. As the last level.
23. As the last level, or a file of its own.
24. As sound files beside the file, in a zip.
25. It holds one mesh.
26. On the finest level.
27. The moment you choose; flames and smoke stay behind.
28. Only its shape: curled leaves and what has grown.
29. They stay in the one mesh, with a list beside it.
30. As pictures beside the file, in a zip.
>>>>>>> main

**Not tested in the real programs.** The files are read back with three.js only. Nobody has yet opened them in Unity, Unreal, Godot or Blender for this table, and the scripts in the engine kits (particles, pickable parts, far-away pictures) were written from those engines' documentation and have not been run. Tell us what you find.

## The switches

One object, read by `createPlant`, `createField`, `createLOD` and every exporter. A switch you leave out keeps what that call does without it.

```js
const file = await exportGLB({ family: 'sporecannon', seed: 3 }, { features: { bones: true, effects: true, harvest: true, glow: false } })
```

| Switch | What it is | At first | Rough cost |
| --- | --- | --- | --- |
| `glow` | Glow. The light that comes out of it | on | none |
| `glass` | See-through parts. Jelly, bladders and clear caps | on | up to 1 more draw call |
| `pearl` | Pearly sheen. Shifting colour, like the inside of a shell | on | none |
| `finish` | Rich materials. Real glass, pearl, wet shine and brighter light, for programs that know them | off | none |
| `textures` | Painted textures. Colour, light and shine as pictures, with a UV map | off | 4 textures |
| `surface` | Fine surfaces. Bark, scales, velvet, ice and more, with relief and light in the skin (needs `textures`) | off | 1 texture |
| `relief` | Fine relief. A normal map with small bumps (needs `textures`) | off | 1 texture |
| `hologram` | Hologram. Drawn as projected light, in one of 24 looks | off | none |
| `wind` | Wind and breath. A loop of swaying, breathing and beating | on | none |
| `bones` | Bones. A skeleton you can pose, light on the processor | off | none |
| `grow` | Growing. A clip from sprout to full size | off | none |
| `open` | Opening. A clip that opens its flowers from closed | off | none |
| `fourth` | Fourth dimension. Turned through, or sliced by, a direction you cannot point in | off | none |
| `touch` | Touch. A clip of how it flinches when touched | off | none |
| `colliders` | Collision shapes. Capsules round the trunk and thick limbs | off | none |
| `lods` | Lighter copies. Three levels for near, middle and far | off | about 60% more triangles in all |
| `cards` | Light cards. Leaves drawn on cards: about a thousand triangles in all, for crowds and phones | off | 4 textures |
| `saw` | Saw cuts. Where it was sawn, how wide, and how the top falls. The cut itself is part of the plant | off | none |
| `voice` | Voice. The sounds it makes: its call, a touch, an alarm | off | none |
| `seed` | Its seed. A seed you can hold, as an object of its own beside the plant | off | about 10% more triangles in all, up to 1 more draw call |
| `afflict` | Burnt, frozen or ill. One moment of it, baked in: charred wood, icicles, whatever has moved in. Half burnt unless you ask for something else | off | about 120% more triangles in all |
| `effects` | Effects. Spores, embers, bubbles and drips: where they start and how they move | off | up to 1 more draw call |
| `behaviours` | Behaviour. What it does when somebody comes near | off | none |
| `harvest` | Pickable parts. Fruit, heads and leaves as objects of their own, with names and rarity | off | up to 12 more draw calls |
| `impostor` | Far-away pictures. Eight views on one picture, to draw a distant plant as two triangles | off | 3 textures |

A switch may carry options in place of `true`: `harvest: { most: 24 }` (at most this many parts), `effects: { most: 160, points: 8 }` (particles in the air, points for each release), `grow: { seconds: 5 }`, `open: { seconds: 2.5 }`, `impostor: { tile: 256 }` (pixels a view), `behaviours: { spit: true, hide: null }` (as `traitsOf`).

When a switch needs a file beside the model, the download is a zip: look at `blob.type`.

For a link: `packFeatures({ effects: true, glow: false })` gives `-glow,effects`, and `readFeatures(text)` reads it back.

## plant.json

Metres, seconds and radians, right-handed, +Y up, the foot at the origin: glTF's own axes. Colours are linear RGB. In GLB and glTF the same object is `extras.astrobotany` on the plant's root node.

| Field | What it holds |
| --- | --- |
| `format`, `version` | `"astrobotany-plant"`, 1 |
| `name`, `latin`, `family`, `seed`, `height`, `reach` | which plant this is, and how big |
| `bones`, `clips` | how many bones the file has, and the names of its clips: `Loop` or `Wind`, `Grow`, `Open`, `Touch` |
| `features` | the switches that added something |
| `effects.wind` | how fast a breeze carries things here, m/s |
| `effects.releases[]` | `{ id, kind, name, amount 0..1, season: [flush, bloom, spore, dormant], when, stock, refill, does, particles }`: what it gives off, when, and what that does to whoever meets it (`seed`, `heal`, `poison`, `burn` ...) |
| `...particles[]` | `{ shape, count, rate (a second), life, size and sizeEnd (radius), speed, spread (degrees), fall (steady settling speed, below 0 it rises), drag, swirl, wind, alpha, glow, rest, burst, tint: [r, g, b, how much] }`, for the whole plant: share `rate` among the points of its release |
| `effects.emitters[]` | `{ name, release, kind, at, dir, radius, colour }`, and with a skeleton `bone` and `local`, the place in that bone's own space. In GLB, glTF and FBX an empty node of that name stands there too, on its bone, looking along +Z |
| `behaviours` | `{ temper, tool, health, regrow, traits: [{ name, reach, ... }] }`, as `traitsOf` |
| `harvest[]` | `{ id, node, kind, name, at, axis, centre, radius, yield, luck, regrow }`: `node` is the object of that name in the model, whose own origin is where it is attached |
| `colliders[]` | capsules, in USDZ, PLY and STL downloads. GLB and glTF keep them in `extras.colliders`, the others in `colliders.json` |

## Far-away pictures

`<name>_far_colour.png` (with a cut-out), `<name>_far_normal.png` (which way each spot faces, in the plant's own axes) and `<name>_far_glow.png` show the plant from eight sides, four across and two down. `<name>_far.json` gives the size of a view in metres, its centre and the direction of each. Draw a card of that size that turns about the vertical to the camera, with the view nearest to it. In three.js use `createImpostor`, which keeps depth and blends 64 views.
