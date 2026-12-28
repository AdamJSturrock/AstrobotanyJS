# The Studio

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/studio.jpg" alt="The Studio on a wide screen: plants to choose on the left, the plant in the middle, its planet on the right"></p>

The Studio grows plants in the browser: find a family, press **New plant** for a relative, change anything about it, and take it away as a picture, a link or a 3D file. Open it at [adamjsturrock.github.io/AstrobotanyJS](https://adamjsturrock.github.io/AstrobotanyJS/) in a current Chrome, Edge, Firefox or Safari, or run your own copy with `npm install` and `npm run dev` (then open `http://localhost:5190`).

<p align="center"><img src="media/studio-phone.jpg" alt="The Studio on a phone: the plant, search, colours, planets and cutting, each with the plant in sight"></p>

## Where things are

Everything is in five groups, the same on a phone and on a desktop:

| Group | Panels |
| --- | --- |
| **Find** | Plants (every family, with the search), Describe (your own words), Yours (kept and lately seen), Side by side (dozens to compare) |
| **Shape** | Body, Heads, Leaves, Fruit, Growths, Alien, Behaviour, Age, Cut, Afflict (burn, freeze, infect), Mix two |
| **Look** | Colour, Glow, Matter, Season, Camera, Detail, Effects |
| **World** | Planet, Sky, Wind, Scale, Forest |
| **Share** | 3D file, Link, Picture, Inside (bones, colliders, figures) |

- **On a phone or an upright tablet** five tabs stand under your thumb. A tab opens a sheet over the lower half, so the plant stays in sight and moves up into the space left. Drag the sheet's grip to one of three heights (low, half, tall), or press the grip to step through them. Pull it down, or press the tab again, to put it away. On a phone held sideways the tabs stand at the right edge and the sheet beside them.
- **On a wide screen** Find is at the left and the settings at the right. Drag a panel's inner edge to set its width, press its arrow (or `F`, `G`) to fold it to a strip, and `H` to hide everything but the plant. Widths, folds and the panel you had open are remembered.
- **The row under the plant** rides on top of the sheet: Undo, Redo, **Compare** (hold it to see the plant as it first came), Small change (on a phone it is under Shape, Body), **Surprise me** (any plant at all) and **New plant** (another of this family).
- By the plant's name: the badge says how finely it is built (press it to change that), the heart keeps the plant, and the question mark shows the first steps again, or the keys on a desktop.

## Searching

One box, at the top of Find (`/` from anywhere). It finds families by name, by what they are like on Earth, by habitat, kind and behaviour, and above them planets, skies, single dials and things to do: try `ice`, `dark`, `taller`, `chop`, `glb`. When no family answers, one press grows the words as a description. **Filter** opens kinds, behaviours, habitats and the order; each filter says how many it would show. On a desktop, rest the pointer on a family for a bigger picture and what it is.

## Changing a plant

- **A dial**: drag it, type an exact number, or double-click it to go back to the family's usual value. The lock beside it holds it when you press New plant. A group has a lock of its own, and **Shuffle** draws that group again and leaves the rest.
- Families with an anatomy of their own show only the dials they read. A dial no panel names turns up under Alien.
- **Undo** (a hundred steps) takes back changes to the plant, what was done to it (the saw), the planet and the sky. One drag of a dial is one step.
- **Mix two** crosses two families part by part, grafts whole bodies, or invents a species from a name (`Frostlamp`). To choose a parent press its card, then any family.
- **Cut** saws the plant through. The cut stays on while you look at other plants and goes into pictures and 3D files; links carry the whole plant.
- **Detail**: Auto, Hero, Game, Field or Far. Auto grows Hero plants on any device that keeps up. One that does not first gives up some sharpness, then shadow size, then grows Game plants (`studio/pace.js` decides from measured frame and growing times, and remembers for two weeks). Saved pictures are always at full sharpness.
- **Afflict** burns, freezes or infects the plant, and cures it. Like a cut it goes into 3D files, not into links.
- **Element** puts one of the 128 alien elements or 32 exotic matters into the plant, or a mix of up to three, a trace or all of it, and takes it out again. It goes into links and 3D files.
- **Planet**: 42 named worlds, in groups with a picture of each sky and a search box ("ice", "red", "coral", "storm"), or a random one, with what the world is, why its plants look as they do and the names of its places. Everything you grow then comes from that world, in its colours and under its sky, and Find shows only the families that live there.

## The export panel

**Share, 3D file** saves a GLB at one press. **More formats** (`E`) opens the whole panel:

- **Starting points**: Game ready, Mobile, Film quality and 3D print set the switches, the detail and the format. Change anything after.
- **Format**: GLB, glTF, FBX, OBJ, USDZ, PLY, STL, a LOD bundle, an engine kit or a sprite sheet.
- **Include**: a switch for each thing this plant has, from its glow to its voice. A line under a switch says so when the format keeps it in another way (baked in, or as data for your game), and one line at the end names what the format cannot hold.
- **Size**: detail, the most triangles, and with those switches on, bones and texture size.
- The bottom bar shows triangles, bones and about how big the file will be, worked out from the plant grown at that detail.
- What needs more than one file comes as a zip. **Copy link** takes the switches along (`&features=`) once you have changed them.

## Keyboard

Keys do nothing while you type, or while Cmd or Ctrl is held. `?` shows this list in the Studio.

| Key | Does |
| --- | --- |
| Space, A, V | New plant of this family, Surprise me, Small change |
| Z, Shift Z | Undo, redo |
| C (held) | See the plant as it was before |
| [ and ] | The plant you looked at before, and after |
| K, T, E | Keep it, touch it, export a 3D file |
| N, L, P | Next sky, plant lights, pause or play |
| 1 to 5 | Find, Shape, Look, World, Share |
| F, G, H | Fold Find, fold the settings, hide every panel |
| / and ? | Search, the card of keys |
| Esc | Close what is open; then Side by side, and back |
| Arrows, Enter, R | Side by side: move, open, new ones |
| W A S D, Q, E, Shift | Forest: walk, down, up, faster |

## Mouse and touch

- **Drag** to turn round the plant, **scroll** or pinch to come closer, **right-drag** or two fingers to slide. A press stops the slow turn.
- **Move over the plant** and it feels you: shy plants flinch and flare, bold ones lean towards you, and the shyest pull down into the ground. Across the ground you leave **footsteps** that light the low plants and fade.
- Side by side: scroll or drag along the shelves; press a plant to open it. Forest: drag to look round, scroll to climb.

### Side by side

Dozens of plants on shelves, each at the same size in the same light, with its name, height and family: this world's plants, one of every family, one family, variations of the plant you had, anything at all, crosses, or hybrids; 12, 24, 48 or 96 of them. **New seeds** (R) grows another set.

### Forest

The chosen world's plants as a forest: five of its tall species make the canopy, three low ones the ground cover beneath, two individuals of each, over rolling ground. The canopy reaches the horizon, millions of plants with nothing stored for each one; the ground cover is drawn as far as it can be seen. Every plant has its own size, turn, age and rhythm, so neighbours never breathe or pulse in step. Near plants are drawn whole, further ones simpler, and far away many merge into one, so the forest still reads from kilometres up.

- **Walk**, **30 m**, **300 m**, **3 km**: stand on the ground in a gap between plants, or look down from that height. **Close**: a few low plants side by side, each in its own rhythm (try it with the Night scene).
- The bar counts the plants in the field, those in view (a merged plant counts for all it stands for) and those drawn, and shows the frame rate.
- With no world chosen, the forest grows Second Earth's plants. Choosing another world grows that world's forest.

## Links

The address remembers what is on screen, so a link opens the same view. After the `#`:

| Part | Opens |
| --- | --- |
| `g=...` | The exact plant, as Copy link writes it |
| `seed=7&family=netwood` | Species 7 of a family (the family is optional) |
| `world=Ice moon` or `world=random:42` | A planet, by name or as a random planet's seed |
| `scene=Night` | A scene: Studio, Night, Reef or Dusk |
| `review=all&family=netwood` | Review: `world`, `all`, `family`, `vary`, `mix`, `cross`, or `hybrids` |
| `field` or `field=3 km` | Field, at a view: `Walk`, `30 m`, `300 m`, `3 km` or `Close` |

## Adding a panel

A feature adds itself with one small object. It gets its tab on the phone, its place on the desktop and its lines in the search, and its code is only fetched when someone opens it, so the first download does not grow.

```js
// studio/panels.js: one line
addPanel({ id: 'surface', group: 'look', title: 'Surface', about: 'Bark, scales, velvet', keywords: 'bump relief texture skin', build: (host, api) => import('./panels/surface.js').then(m => m.build(host, api)) })

// studio/panels/surface.js
import { slider, toggle } from '../controls.js'
export function build(host, api) {
  const g = api.genome()
  host.replaceChildren(
    toggle('Fine surfaces', 'Grain you can see up close', !!g.surface, on => api.change({ surface: on || undefined })),
    slider('Relief', { value: +g.surface || 0, about: 'Smooth to rough', set: (v, draft) => api.change({ surface: v }, { draft }) }))
}
```

| Key of the object | Means |
| --- | --- |
| `id`, `group`, `title`, `build` | needed. `group` is find, shape, look, world or share; a title is one or two plain words |
| `about`, `keywords` | one line, and the words a person would type for it |
| `modes` | `'all'`, or some of grow, hybrid, review, field. Left out: grow and hybrid |
| `when(api)` | hides it when it answers false |
| `genes` | groups of dials it shows, so that a search for one of them leads there |

`build` fills `host`. If it returns nothing it runs again whenever the plant changes, and keeps the scroll and the focus; return a function, or `{ refresh, leave }`, to be told instead. `api` (`studio/main.js`) has `genome()`, `change(part, { draft })`, `plant()`, `work()` and `setWork()` for things done to a plant, `stage`, `world()`, `open(panel)`, `say(text)` and more. `studio/controls.js` has the controls: `slider`, `toggle`, `choices` (picture tiles), `chips`, `action`, `note`, `heading`. They bring the 44 px targets, the 14 px text and the labels for screen readers.

## Screen sizes and layout

| Window | What it is |
| --- | --- |
| over 900 px wide | Two panels at the sides, 230 to 460 and 280 to 520 px wide |
| up to 900 px wide, from 320 px | Tabs at the foot and the sheet. At half height it covers the lower half of the window |
| up to 960 × 540 px on its side | Tabs at the right edge, the sheet beside them |

- The camera fits the plant into the space the panels leave, slides it there when they move, and keeps the closeness you chose (`refit()` in `studio/stage.js`).
- Text is at least 14 px; on touch screens what you press is at least 44 px. The page never scrolls sideways and does not zoom by accident; the plant has its own pinch.
- Safe areas, `prefers-reduced-motion` and `prefers-contrast` are respected. Panels that are closed are `inert`. While a page loads it shows the picture of the plant that is coming; a browser with neither WebGPU nor WebGL 2 is told so in plain words.

## Trying it by script

`node tools/studio-tasks.mjs --site out/site --out out/studio-tasks` (after `npm run site`) does ten everyday tasks in Chrome at 360 × 740, 820 × 1180 and 1440 × 900, counts the presses and swipes, lists small text and small targets, and saves a picture of each. `test/studio.test.mjs` checks the panels and the search without a browser.
