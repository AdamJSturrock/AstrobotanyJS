# The trailer

A reveal trailer for AstrobotanyJS, about 88 seconds at 16:9, played live in the browser by [trailer/](../trailer/index.html) and recorded frame by frame by [tools/trailer.mjs](../tools/trailer.mjs). Every plant grows from a fixed seed and every camera move runs on a fixed clock, so a take repeats exactly.

```bash
npm run site                       # or let the recorder build it
node tools/trailer.mjs             # 1920x1080, 60 fps, H.264 -> out/trailer/trailer.mp4
node tools/trailer.mjs --size 3840x2160
node tools/trailer.mjs --preview   # 960x540 at 12 fps, plus a contact sheet per shot
node tools/trailer.mjs --shot lod  # one shot
```

In a browser: `trailer/` plays it, `?shot=<id>` plays one shot, `?t=<seconds>` starts at a time, `?frame=<n>&fps=<f>` holds one exact frame, `?preview=1` grows everything at low detail. Space pauses, the arrow keys step a second. A recorder drives `window.trailer = { duration, shots, seek(t), ready() }`.

## Shape

Five movements, each faster than the last, cut to an imagined score at 120 beats a minute (a beat every 0.5 s). Words come in on the beat, hold for at least a second and a half, and never say more than a viewer can read in one breath.

| Time | Movement | Feeling |
| --- | --- | --- |
| 0:00 – 0:14 | Impossible | Wonder. Something that cannot exist, then a tree out of nothing |
| 0:14 – 0:26 | Variety | Abundance. Too many plants to count, too fast to see them all |
| 0:26 – 0:46 | Life | Intimacy. They breathe, glow, feel, hunt, turn and die |
| 0:46 – 0:62 | Under the skin | Curiosity. How it is made, shown, not told |
| 0:62 – 0:88 | Worlds | Scale. One plant, then millions, then planets; the name |

## Shots

Camera moves ease in and out (smoothstep or a slow exponential) unless said. "Night" is the dark room with the plants' own light turned up and bloom; "Studio" is soft daylight.

### Impossible

1. **void** · 0.0 – 6.0 · *A black hole flower.* Darkness. A slow push in at a low angle on a black hole flower; the light of its own petals bends round the hole. Shallow depth of field, focus on the hole. No words. Cut on the beat.
2. **ignite** · 6.0 – 12.0 · *A seed becomes a tree.* Night. A point of light on dark ground; it bursts upward into a glowing tree in four seconds while the camera cranes up with the crown, ending on the full tree breathing. Words at 8.0: **Grown from a single number.**
3. **mark** · 12.0 – 14.5 · *The name.* Black. The wordmark fades up, holds, a slow scale from 96 % to 100 %, fades.

### Variety

4. **montage** · 14.5 – 23.5 · *Hundreds of kinds.* Hard cuts every half second (eighteen plants), each a different family in its own planet's colours against that planet's sky, turning on a slow turntable at the same size on screen. Words: **473 families** (14.5), **11 worlds** (17.5), **no two alike** (20.5).
5. **crowd** · 23.5 – 27.0 · *Abundance.* Studio light. A lateral dolly along a staggered grid of forty-nine different plants on the studio floor, depth of field falling off behind. Words: **Every seed, a new species.**

### Life

6. **breathe** · 27.0 – 30.0 · Night. A slow orbit on a heart bulb and a lung tree, heartbeats glowing. **They breathe.**
7. **glow** · 30.0 – 33.0 · Night. A low track past a stand of glowing plants, light travelling up their stems. **They shine.**
8. **touch** · 33.0 – 36.0 · Studio. A small glowing hand-light drifts into a shy plant; it flinches and slowly recovers. **They feel.**
9. **hunt** · 36.0 – 38.5 · Studio, close. A trap plant snaps as the light touches it. **They hunt.**
10. **seasons** · 38.5 – 42.5 · Dusk. One tree, orbit, through a whole year: flush, bloom, spore, dormant, flush. **They turn with the year.**
11. **die** · 42.5 – 46.5 · Studio. A plant, locked off, ages from lush through old and dead to a relic crusted with moss. **And return to the ground.**

### Under the skin

12. **wire** · 46.5 – 50.0 · Studio, then the plant turns to clay and its triangles draw over it, edge on edge. Numbers top left, from the plant itself: triangles, vertices. **Every triangle, grown.**
13. **clusters** · 50.0 – 52.5 · The same plant broken into clusters of triangles, each its own colour. Slow orbit. **Built to be drawn fast.**
14. **lod** · 52.5 – 56.0 · Five copies of one plant in a row, finest to coarsest, each tinted by its level with its triangle count beneath. Track along the row. **Detail that follows the eye.**
15. **genome** · 56.0 – 59.5 · Left third: the seed's numbers type in. Right: the plant, then a dial turning (arms, height, colour), the plant re-growing with each step. **Numbers in. Life out.**
16. **splice** · 59.5 – 62.0 · Two parents left and right; between them, their child rises. **Splice any two.**

### Worlds

17. **field** · 62.0 – 70.0 · Second Earth. Walking height among the plants; one long crane up and back to kilometres over a field of millions, the haze turning to the curve of a planet seen from orbit. Words: **Millions of plants.** (63.5), **One planet.** (67.0). The plant count, from the field itself, bottom right.
18. **worlds** · 70.0 – 77.0 · Four cuts, each with a slow push in on one plant of that world in front of its forest: lava world (molten seams in the ground), ice moon (pale, frost), carbon world (dark ground, crystal flowers), gas giant skies (plants floating in amber air). The world's name small, bottom left. **Every world grows its own.**
19. **deep** · 77.0 – 82.0 · Ocean world, under water. A slow glide over a reef of kelp, coral and anemones swaying in the current; light moving on the floor, drifting motes. **Even the deep.**
20. **hero** · 82.0 – 88.0 · Night. A great glowing tree among its forest; the camera rises and settles. The wordmark fades up over it, then the address: **github.com/AdamJSturrock/AstrobotanyJS**. Fade to black.

## Rules for the picture

- Every plant comes from a fixed seed and genome; nothing reads the real clock. `clock.t` is set from the trailer's time each frame.
- Crossfades only where a shot dissolves into another (field into orbit, the last shot out); everything else is a hard cut or a dip to black.
- The tech numbers are read from the plant data on screen, never typed in.
- The wordmark is the SVG in `docs/media/logo-dark.svg`, drawn as it is.
- Haze is drawn by depth in the finishing pass, not with scene fog: fog adds a varying to every plant material, and the leaf material of a forest is already at WebGPU's limit of sixteen.
- Every shot is drawn through the same two passes, so a 4K take needs one set of screen-sized targets, not one per shot.
