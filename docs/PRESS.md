# Ground that gives way

[← README](../README.md) · [Docs](README.md)

All 35 kinds of [alien ground](GROUND.md) can feel what stands on them. Dust keeps a crisp print, sand slides shut, slime closes over, moss springs back, a crust cracks into plates that tip, and living ground lights up under the foot and passes the light on. Walk over twelve of them, or draw a finger over them, in [examples/press.html](../examples/press.html).

It is off unless you ask for it: without a `press`, `groundMaterial` makes the very same shader as before.

## In three.js

```js
import { createCrumbs, createPress, groundMaterial, pressWhere } from 'astrobotanyjs/three'

// `maps`: baked grounds; `height`: your terrain's (x, z) => metres
let where = null
const press = createPress({ ground: (x, z) => where?.ground(x, z), hold: (x, z) => where?.hold(x, z) ?? 1 })
const material = groundMaterial(maps, { press })
where = pressWhere(maps, material.userData.ground, { height }) // moss answers as moss, the rock beside it as rock
scene.add(createCrumbs(press, { look: (x, z) => ({ ink: [0.3, 0.26, 0.2], light: [1, 0.4, 0.1], y: height(x, z) }) }))

function plantFoot(x, z, dx, dz, side) { press.stamp({ x, z, dx, dz, side, kind: 'foot' }) }
function frame(dt) {
  press.move(player.x, player.z); press.step(dt); press.update(renderer) // then draw
}
```

With one ground everywhere, `createPress({ ground: 'emberveil' })` is enough.

| Call | What it does |
| --- | --- |
| `press.stamp(mark)` | Something stands there. Call it once for each foot that lands. Answers `null` if nothing was pressed, else `{ x, z, answer, depth, contact }`: `answer.voice` says what it should sound like |
| `press.step(seconds)` | Sides slide, marks heal, light fades. In steps of 1/60 s inside, so the same marks give the same ground |
| `press.move(x, z)` | The window (7 m) goes with you |
| `press.update(renderer)` | Sends what changed to the card, once a frame |
| `press.at(x, z)` | `{ sink, rise, pack, wet, fresh, answer }`: put feet at the height less `sink` |
| `press.on(f)` | `f(result, mark)` for every mark: sound, a rumble, puffs |
| `press.clear()`, `press.dispose()` | Untouched again; gone |

A mark is `{ x, z, dx, dz, kind, side, pressure, width, length }`. `dx, dz` is where it points. `pressure` 1 is a grown walker. For what rolls or drags, add `fromX, fromZ`, where it was at the last mark, and for a wheel `travel`, the metres it has rolled.

| `kind` | What presses |
| --- | --- |
| `foot` | A boot with a heel, a ball and bars across the sole; `side` is -1 left, 1 right |
| `paw` | Three long toes with claws, a pad and a spur behind |
| `pad` | A round foot with rings under it, for what hops or hovers |
| `tip` | A fingertip, a stick |
| `body` | Something lying down |
| `wheel` | A tyre |

What stands in a print: the hole is there for the eye, but the ground's mesh stays where it was, so it would hide a foot drawn inside. Draw feet a hand nearer to the eye, as `sunk()` in `examples/press/walker.js` does.

## How each ground answers

`GROUND_ANSWERS` holds the numbers; `answerOf('goo', { heal: 9 })` gives you one with your own over it, for `createPress({ ground })`. Sink is for a grown walker. Rim is the share of what is pressed down that comes up beside it. Back: the time until half of it is gone.

| Name in code | Ground | What it does | Sinks | Rim | Back | Light | Water |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sporedust` | Spore dust | Velvet, and deep. It keeps every toe, and a little of it flies off. | 9.5 cm | 30% | stays | spore, under the foot, 3 s | 0 |
| `emberash` | Ash with embers | Soft as snow, with embers still breathing in the floor of the print. | 8.5 cm | 26% | stays | lava, under the foot, 9 s | 0 |
| `emberveil` | Fire under ash | Step through the ash and the fire under it opens like an eye. | 5 cm | 30% | stays | lava, threads, 0.3 m/s, 15 s | 0 |
| `crystalsand` | Crystal sand | It slides back in from the sides, glittering as it goes. | 6 cm | 72% | 120 s | gem, under the foot, 2.5 s | 0 |
| `litter` | Fallen leaves | Leaves crackle, sink to the black humus, and slowly rise again. | 5 cm | 40% | 25 s | none | 0 |
| `bonegravel` | Bone gravel | Old bones shift, tip and knock together. | 3.2 cm, plates 6 cm | 65% | stays | none | 0 |
| `coralrubble` | Coral rubble | Dead coral clinks aside, and the living bits blush. | 3.4 cm, plates 6.5 cm | 60% | stays | coral, cracks, 0.8 m/s, 5 s | 0 |
| `glassshingle` | Glass shingle | Glass tips over glass, and every edge catches the light. | 2.4 cm, plates 7.5 cm | 55% | stays | gem, cracks, 3 m/s, 2.2 s | 0 |
| `glowclay` | Cracked glowing clay | The baked crust cracks into plates that tip, and the heat looks out between them. | 4.2 cm, plates 10.5 cm | 30% | stays | lava, cracks, 0.5 m/s, 10 s | 0 |
| `saltpolygon` | Salt polygons | Thin salt snaps underfoot, and brine stains the break. | 2.6 cm, plates 10 cm | 40% | stays | none | 0.5 |
| `saltpan` | Salt pan plates | Curled plates of salt give way and stand on edge, brine shining under them. | 4 cm, plates 13 cm | 40% | stays | none | 0.5 |
| `combcrust` | Honeycomb crust | The wax skin breaks cell by cell, and lets out what light was in it. | 4.2 cm, plates 5.5 cm | 20% | stays | glow, under the foot, 6 s | 0 |
| `lumice` | Ice over light | Snow packs to blue over the ice, and something far below answers. | 5.5 cm | 34% | stays | glow, cracks, 2.2 m/s, 5 s | 0 |
| `hoarfrost` | Hoarfrost | Frost melts under you to black wet ground, and creeps back over it. | 1.6 cm | 10% | 26 s | none | 1 |
| `biosilt` | Biolume silt | Cold light wakes in the mud and runs away from your foot. | 7.5 cm | 50% | 60 s | glow, points, 0.9 m/s, 5 s | 1 |
| `oilmud` | Oil-film mud | Slick mud squeezes up, and oil draws colours in every step. | 7 cm | 50% | 45 s | none | 0.8 |
| `peat` | Peat | It gives a long way, and black water wells up in the hole. | 8.5 cm | 32% | 30 s | none | 1 |
| `tar` | Tar | Tar takes your foot slowly, stretches, and slowly lies flat again. | 7.5 cm | 65% | 7 s | none | 0 |
| `slimefilm` | Slime film | Slime parts, shines, and closes over where you were. | 5.5 cm | 65% | 3.2 s | glow, under the foot, 3.5 s | 0 |
| `goo` | Goo | It dents, wobbles, and swells shut behind you. | 9 cm | 70% | 2.4 s | goo, rings, 0.7 m/s, 2.5 s | 0 |
| `breathmoss` | Breathing moss | Moss holds the shape of your foot for a breath, then springs back. | 8.5 cm | 8% | 6 s | glow, points, 0.7 m/s, 4 s | 0 |
| `sporecarpet` | Spore carpet | Pinhead caps bow under you and light up, ring after ring. | 5.5 cm | 5% | 9 s | glow2, points, 1 m/s, 5 s | 0 |
| `fungalmat` | Fungal mat | The threads feel you, and pass it on in light. | 4 cm | 14% | 16 s | glow, threads, 1.2 m/s, 5 s | 0 |
| `rootcarpet` | Root carpet | The roots do not give. They carry the news of you away as light. | 2.2 cm | 10% | 8 s | glow, threads, 2.2 m/s, 4 s | 0 |
| `silkfloor` | Silk floor | The whole web dips, trembles, and pulls itself tight. | 6 cm | 0% | 0.7 s | glow, threads, 3 m/s, 2.5 s | 0 |
| `veinflesh` | Flesh with veins | The skin blanches where you stand, and its veins race. | 6 cm | 40% | 2.6 s | glow, threads, 1.6 m/s, 3 s | 0 |
| `scalehide` | Scaled hide | Something very large feels you. The hide dimples, and a shiver runs off. | 3.5 cm | 30% | 1.4 s | glow, rings, 2.6 m/s, 2 s | 0 |
| `chitinplate` | Chitin plates | The armour dips plate by plate, light in its seams, and clicks back. | 2.6 cm, plates 17 cm | 20% | 1.1 s | glow, cracks, 2.8 m/s, 2.4 s | 0 |
| `metalscale` | Metal scale | Living metal dips, rings, and settles bright. | 2.2 cm, plates 12 cm | 30% | 1.2 s | metal, rings, 5 m/s, 1.8 s | 0 |
| `crystalscree` | Crystal scree | It does not give. It chimes, and sparks run through the cracks. | nothing | 0% | 5 s | gem, cracks, 2.6 m/s, 2.6 s | 0 |
| `obsidian` | Obsidian flow | Black glass rings under you, and light flickers in its breaks. | nothing | 0% | 7 s | lava, cracks, 3.4 m/s, 1.8 s | 0.2 |
| `agatefloor` | Agate floor | Polished stone keeps only the damp of your soles, and hums along its rings. | nothing | 0% | 9 s | pig2, rings, 1.8 m/s, 2.4 s | 0.7 |
| `rimpools` | Terrace pools | Warm water jumps from your foot and dries on the stone. | nothing | 0% | 11 s | glow2, rings, 1 m/s, 2 s | 1 |
| `basalttiles` | Basalt tiles | Rock. It keeps the wet of your soles for a moment, and nothing else. | nothing | 0% | 8 s | none | 0.7 |
| `lichenpave` | Lichen pavement | Rock takes nothing. The lichen bruises pale where you trod. | nothing | 0% | 60 s | none | 0 |

Two grounds under one foot each answer for themselves. Still water, ice and glass inside a ground take no mark where its answer says `firm`.

## On a server, or without three.js

`createPressField(options)` is the same without the drawing: `stamp`, `step`, `move`, `at`, and `take(onMap, onTrace)` for the rectangles that changed. `map` holds half floats, four to a cell: metres pressed in, metres pushed up, packed, fresh. It is a ring: a place `x, z` lies at `x / size, z / size`, wrapped, and stays there while the window moves.

## What it costs

- **Memory** is 7.5 MB with the copies on the graphics card, and 0.6 MB more for the fine lines the light runs along, which all presses share.
- **Processor**, measured in Node on a shared computer and not on a phone: 0.2 to 0.4 ms a frame on average while something walks, a millisecond or two in the frame where a foot lands, and under 0.1 ms at rest. Dust at rest costs nothing.
- **Sent to the card**: 8 to 45 KB a frame while walking, nothing at rest. All of it, 2.6 MB, only at the start.
- **Drawing**: ground nobody has touched costs one look at a list of bits. In a print the line of sight is followed in 13 steps and the sun looked for in 6; `quality: 'low'` takes 8 and 4.

Trails stay sharp for 3 m round you, and are drawn softly up to 12 m. What leaves the window is kept (about 100 steps), goes on healing, and is sharp again when you come back.

## Thanks

The solver grew out of [GroundsJS](https://github.com/maxliebscher/GroundsJS) by Max Liebscher (Apache-2.0): broken edges, the volume that comes up as a rim, sand that slides, a grid that stays in place as you walk. `src/ground/press.js` says what was changed; the notice is in [THIRD_PARTY.md](../THIRD_PARTY.md). The shaders, the answers and the light are our own.
