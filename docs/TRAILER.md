# The trailer

[← README](../README.md) · [All docs](README.md)

A reveal trailer for AstrobotanyJS, about 67 seconds at 16:9, played live in the browser by [trailer/](../trailer/index.html) and recorded frame by frame by [tools/trailer.mjs](../tools/trailer.mjs). Every plant grows from a fixed seed and every camera move runs on a fixed clock, so a take repeats exactly.

```bash
npm run site                       # or let the recorder build it
node tools/trailer.mjs             # 1920x1080, 60 fps, H.264 -> out/trailer/trailer.mp4
node tools/trailer.mjs --size 3840x2160
node tools/trailer.mjs --preview   # 960x540 at 12 fps, plus a contact sheet per shot
node tools/trailer.mjs --shot lod  # one shot
```

In a browser: `trailer/` plays it, `?shot=<id>` plays one shot, `?t=<seconds>` starts at a time, `?frame=<n>&fps=<f>` holds one exact frame, `?preview=1` grows everything at low detail. Space pauses, the arrow keys step a second. With `trailer/music.mp3` in place the page plays the music and keeps the picture on its clock (a browser that blocks sound until a click says so). A recorder drives `window.trailer = { duration, shots, seek(t), ready() }`.

## Music

`trailer/music.mp3` is the score, and `trailer/beats.js` holds its beats and its lift. Both are missing until the track is made, and the cut then runs on a steady 120 beats a minute.

The track is made with one Suno call (sunoapi.org, model V6, 12 credits), through the same API as Songs of Stone's `tools/generate_music.js`:

```bash
SUNO_API_KEY=... node tools/trailer-music.mjs --seconds 70   # two takes -> out/music/take0.mp3, take1.mp3
cp out/music/take1.mp3 trailer/music.mp3                    # the better take
python3 tools/trailer-beats.py                              # beats and lift -> trailer/beats.js
node tools/trailer.mjs                                      # records, then muxes the music: AAC 256k, 1.5 s fade at the end
```

The prompt is in `tools/trailer-music.mjs`: instrumental ethereal sci-fi space ambient, airy synth pads, shimmering arpeggios, deep sub swells, a slow build to a huge cinematic lift at the grid reveal, and a clean ending. `tools/trailer-beats.py` uses the beat tracker from Songs of Stone (`tools/camps/reel_beats.py`). It takes the lift as the beat between 35 and 60 s where the music gets loudest fastest. The director stretches the shots before the grid so the grid starts on the lift, then moves every cut to the nearest beat. Each shot plays its own time (`take`) across the seconds it gets, so a cut that moves only changes the shot's speed.

## Shape

The cut opens with the most spectacular material and moves fast: most shots run 2 to 3 seconds, hard cuts land on the beat, and crossfades are kept for the field dissolving into orbit and the closing fade. The cut is listed in `CUT` at the end of `trailer/shots.js`.

| Time | Movement | Shots |
| --- | --- | --- |
| 0:00 – 0:10 | Hook | **void** (black hole flower, 2.5 s), **ignite** (seed to tree, 3 s, *Grown from a single number.*), **flash** (ten families, one every quarter second), **mark** (the wordmark) |
| 0:10 – 0:17.5 | Worlds | **worlds** (lava, ice, carbon, gas giant, about a second each, *Every world grows its own.*), **deep** (the reef, *Even the deep.*) |
| 0:17.5 – 0:33 | Life | **breathe**, **glow**, **touch**, **hunt**, **seasons**, **die**, 2 to 3 s each, each with its line |
| 0:33 – 0:43 | Under the skin | **wire**, **lod**, **genome**, **splice** |
| 0:43 – 0:49 | Scale | **field**: walking height up to orbit, *Millions of plants. One planet.* |
| 0:49 – 1:01 | The wall (centrepiece, on the music's lift) | **grid**, below |
| 1:01 – 1:06.5 | End | **hero**: the glowing tree, the wordmark and the address, fade to black |

### The wall

**grid** · 12 s. The shot opens on one plant, a spiral rose filling the screen on its own dark tile. The camera pulls back on an even log of distance, from 2 m to 100 m, and the plant turns out to be one tile in a wall of 128 × 72 (9,216 tiles). Every tile regrows a new plant from a new seed on its own beat (1.4 to 3.6 s), turning slowly. Its card flares in its planet's sky colour as the plant grows in, so the whole wall shimmers. The centre tile keeps its plant for 3.4 s and then joins in. Words: **Infinite alien plants** (2.3 s), then **Infinite possibilities** (6.7 s) with the family and world counts, read from the code, beneath.

To stay fast, the shot grows a pool of 40 species twice: once in detail, used while a tile is more than 70 px tall, and once coarse (detail 0.05) for the far wall. Each species is one instanced mesh, kept under 1,024 copies so its matrices sit in a uniform buffer. The tiles each frame are worked out from fixed seeds, so a frame repeats exactly. Glow and bloom fall as the wall grows, so thousands of tiny lights don't bloom into a haze.

### Every shot

What each shot shows. The times are from the first cut: each shot now plays the stretch of its own time given in `CUT`, faster than written here.

Camera moves ease in and out (smoothstep or a slow exponential) unless said. "Night" is the dark room with the plants' own light turned up and bloom; "Studio" is soft daylight.

### Impossible

- **void** · 0.0 – 6.0 · *A black hole flower.* Darkness. A slow push in at a low angle on a black hole flower; the light of its own petals bends round the hole. Shallow depth of field, focus on the hole. No words. Cut on the beat.
- **ignite** · 6.0 – 12.0 · *A seed becomes a tree.* Night. A point of light on dark ground; it bursts upward into a glowing tree in four seconds while the camera cranes up with the crown, ending on the full tree breathing. Words at 8.0: **Grown from a single number.**
- **mark** · 12.0 – 14.5 · *The name.* Black. The wordmark fades up, holds, a slow scale from 96 % to 100 %, fades.

### Variety


### Life

- **breathe** · 27.0 – 30.0 · Night. A slow orbit on a heart bulb and a lung tree, heartbeats glowing. **They breathe.**
- **glow** · 30.0 – 33.0 · Night. A low track past a stand of glowing plants, light travelling up their stems. **They shine.**
- **touch** · 33.0 – 36.0 · Studio. A small glowing hand-light drifts into a shy plant; it flinches and slowly recovers. **They feel.**
- **hunt** · 36.0 – 38.5 · Studio, close. A trap plant snaps as the light touches it. **They hunt.**
- **seasons** · 38.5 – 42.5 · Dusk. One tree, orbit, through a whole year: flush, bloom, spore, dormant, flush. **They turn with the year.**
- **die** · 42.5 – 46.5 · Studio. A plant, locked off, ages from lush through old and dead to a relic crusted with moss. **And return to the ground.**

### Under the skin

- **wire** · 46.5 – 50.0 · Studio, then the plant turns to clay and its triangles draw over it, edge on edge. Numbers top left, from the plant itself: triangles, vertices. **Every triangle, grown.**
- **lod** · 52.5 – 56.0 · Five copies of one plant in a row, finest to coarsest, each tinted by its level with its triangle count beneath. Track along the row. **Detail that follows the eye.**
- **genome** · 56.0 – 59.5 · Left third: the seed's numbers type in. Right: the plant, then a dial turning (arms, height, colour), the plant re-growing with each step. **Numbers in. Life out.**
- **splice** · 59.5 – 62.0 · Two parents left and right; between them, their child rises. **Splice any two.**

### Worlds

- **field** · 62.0 – 70.0 · Second Earth. Walking height among the plants; one long crane up and back to kilometres over a field of millions, the haze turning to the curve of a planet seen from orbit. Words: **Millions of plants.** (63.5), **One planet.** (67.0). The plant count, from the field itself, bottom right.
- **worlds** · 70.0 – 77.0 · Four cuts, each with a slow push in on one plant of that world in front of its forest: lava world (molten seams in the ground), ice moon (pale, frost), carbon world (dark ground, crystal flowers), gas giant skies (plants floating in amber air). The world's name small, bottom left. **Every world grows its own.**
- **deep** · 77.0 – 82.0 · Ocean world, under water. A slow glide over a reef of kelp, coral and anemones swaying in the current; light moving on the floor, drifting motes. **Even the deep.**
- **hero** · 82.0 – 88.0 · Night. A great glowing tree among its forest; the camera rises and settles. The wordmark fades up over it, then the address: **github.com/AdamJSturrock/AstrobotanyJS**. Fade to black.

## Rules for the picture

- Every plant comes from a fixed seed and genome; nothing reads the real clock. `clock.t` is set from the trailer's time each frame.
- Crossfades only where a shot dissolves into another (field into orbit, the last shot out); everything else is a hard cut or a dip to black.
- The tech numbers are read from the plant data on screen, never typed in.
- The wordmark is the SVG in `docs/media/logo-dark.svg`, drawn as it is.
- Haze is drawn by depth in the finishing pass, not with scene fog: fog adds a varying to every plant material, and the leaf material of a forest is already at WebGPU's limit of sixteen.
- Every shot is drawn through the same two passes, so a 4K take needs one set of screen-sized targets, not one per shot.

## Music

`trailer/music.mp3`: an original instrumental made for this trailer with ElevenLabs Music (67 s, loudness-normalised to -14 LUFS). Soft opening, build from 0:16, peak 0:45 to 0:58 under the grid wall, fade to silence by 1:02.
