# The Studio

[← README](../README.md) · [All docs](README.md)

The Studio grows plants in the browser: pick a family, press Space for a new species, turn every dial, and judge dozens of plants side by side. Open it at [adamjsturrock.github.io/AstrobotanyJS](https://adamjsturrock.github.io/AstrobotanyJS/) in a current Chrome, Edge or Safari, or run your own copy with `npm install` and `npm run dev` (then open `http://localhost:5190`).

It has three modes: **Grow**, one plant at a time, **Review**, shelves of plants to compare, and **Field**, a world's plants as a forest that goes on to the horizon.

## Keyboard

Keys do nothing while you type in a box or a menu, or while Cmd or Ctrl is held.

| Key | Grow | Review | Field |
| --- | --- | --- | --- |
| Space | New species | | |
| A | Anything: a plant of any family | | |
| V | Vary: the same plant with its dials nudged | | |
| Z | Undo (a hundred steps) | | |
| Shift Z | Redo | | |
| K | Keep the plant on the shelf | | |
| E | Open the Export 3D Asset dialog | | |
| Arrow keys | | Move the selection | Move |
| Enter | | Open the selected plant in Grow | |
| R | | New seeds | |
| Esc | Go to Review | Back to Grow | Back to Grow |
| N | Next scene: Studio, Night, Reef, Dusk | Next scene | Next scene |
| P | Pause or play every plant | Pause or play | Pause or play |
| W, A, S, D | | | Move (Shift to go faster) |
| Q, E | | | Down, up |

## Mouse and touch

- **Drag** to turn round the plant, **scroll** or pinch to come closer, **right-drag** to slide. A click stops the slow turn.
- **Move the pointer over the plant** and it feels you: shy plants flinch and flare, bold ones lean towards you, and the shyest pull down into the ground. Across the ground the pointer leaves **footsteps** that light the low plants and fade.
- On a dial: drag, type an exact number in its box, or **double-click** to put it back to the family's usual value.
- In Review: scroll or drag to move along the shelves, point at a plant to select it, click it to open it in Grow.
- In Field: drag to look round, scroll to climb or come down.

## The panels

### Field guide (left)

- **Grow / Review / Field** switches mode.
- **World** chooses a planet: one of the 42 named worlds, in groups with a picture of each sky and a search box ("ice", "red", "coral", "storm"), or a random one. Under it stand what the world is, why its plants look as they do and the names of its places. Everything you grow then comes from that world, in its colours and under its sky, and the guide shows only the families that live there. "Any world" goes back to every family in any colours.
- **Search** finds families by name, by what they answer to on Earth, by habitat or by their description.
- **Families**, grouped by habitat, each with its picture. Click one to grow it.

### Toolbar (top)

- **Scene**: Studio, Night, Reef (everything under water) and Dusk; and World, the chosen planet's own sky, when a planet is picked.
- **Show**: Full; Clay, plain grey to judge shape; Light, only the plants' own light; Outline, a dark shape on pale ground.
- **Detail** (Grow): Auto, Hero, Game, Field or Far. The plant regrows with fewer or more triangles and dissolves into the new one. Far is the coarse copy a field draws far away. The badge under the plant's name says which is on show, or that a quick draft stands in while a finer one grows; press it to change the level.
  Auto grows Hero plants on any device that keeps up. One that does not first gives up some sharpness, then shadow size, then grows Game plants (`studio/pace.js` decides from measured frame and growing times, and remembers for two weeks). Saved pictures are always at full sharpness.
- **Camera** (Grow): stand in front, to the side, above, below, or close up.
- **Conditions**: Current (strength of the wind or water), Speed (of all movement), Glow (brightness of the plants' light), Travelling light (0 makes the light steady), and Ground (Grow): lower it to see what grows below the ground.
- **Pause** (P), and **Step** while paused to move a tenth of a second at a time.
- **Turn**: the slow turn round the plant. **Person**: a 1.8 m figure beside the plant, for scale. **Bones**: preview the generated skeletal rig. **Colliders**: preview trunk and branch collision capsules.

### Name (top)

The plant's Latin and common names, its family, and what the family is.

### Editor (right)

- A line with the plant's triangles, height and seed.
- **Shape, Heads, Covering, Second growth, Roots**: pictures of the parts the plant can use (skeleton, stem, heads, covering, second growth, roots) and every dial of each group, with Height under Shape. Families with an anatomy of their own show only the dials that family reads.
- **Life, Light, Movement**: how the plant lives. Breathing, heartbeat, throb, restlessness, shyness and the rim wave; how its light travels; and, for plants without roots, floating, wandering, tumbling and spinning.
- **Colour**: palettes, Hue, and the skin's Markings.
- **Age and season**: Age (sprout to grown), Season (Flush, Bloom, Spore, Dormant and round again), **Watch it grow**, and a button for each season.
- **Saw**: Whole, Stump, Stump and top, or Top. Then Cut height, Cut angle, the way it Faces, Snapped (splinters in place of a clean cut) and Regrowth. Lowest leaves and Highest leaves strip the plant below or above a height. A dead plant has Splintered branches. The saw stays on while you look at other plants, and exports carry the cut; links do not.
- Each group has a **pin** that holds the whole group when you grow a new species, and **Re-roll** to redraw that group alone. Each dial and part has its own pin too.

### Actions dock (bottom right)

A separate box pinned to the bottom right on desktop so actions stay in reach without scrolling the dials panel (which ends above it and scrolls on its own):

- **Grow (and Hybrid)**: **Export 3D…** (opens the Export Studio dialog for rigged or morph-animated GLB/glTF, rigged FBX 7.4, OBJ + PBR textures, USDZ, PLY, STL, Multi-LOD bundles, Sprite Sheets, or Blender/Godot/Unity/Unreal/Three.js Engine Kits, `E`; see [The export panel](#the-export-panel)), **Save picture** (PNG of the view), **Keep** (add to the shelf, `K`), **Copy link** (opens this exact plant), and **Copy code** (the JavaScript that grows it).
- **Review**: **Save picture** (PNG of the review wall) and **Copy link** (opens this review view).

### The export panel

- **Starting points**: Game ready, Mobile, Film quality and 3D print set the switches, the detail and the format. Change anything after.
- **Format**: GLB, glTF, FBX, OBJ, USDZ, PLY, STL, a LOD bundle, an engine kit or a sprite sheet.
- **Include**: a switch for each thing this plant has, from its glow to its voice. A line under a switch says so when the format keeps it in another way (baked in, or as data for your game), and one line at the end names what the format cannot hold.
- **Size**: detail, the most triangles, and with those switches on, bones and texture size.
- The bottom bar shows triangles, bones and about how big the file will be, worked out from the plant grown at that detail.
- What needs more than one file comes as a zip. **Copy link** takes the switches along (`&features=`) once you have changed them.

### Grow bar (bottom)

- **New species** (Space): a new species of the same family, or of the chosen world. Pinned dials and groups stay as they are.
- **Anything** (A), **Vary** (V), **Undo** (Z), **Redo** (Shift Z).
- **See 24 more**: Review with 24 more of this family. **See variations**: Review with variations of this plant.

### Shelf (bottom)

The plants you kept, up to 24, saved in this browser. Click one to bring it back, or press its close button to drop it.

### Review

- **What to review**: this world's plants, one of every family, one family, variations of the plant you were editing, anything at all, crosses between species, or hybrids.
- **How many**: 12, 24, 48 or 96 plants. **New seeds** (R) grows another set.
- Every plant stands at the same size in the same light, with its name, height and family. Click any card or press Enter to open it in Grow.

### Field

The chosen world's plants as a forest: five of its tall species make the canopy, three low ones the ground cover beneath, two individuals of each, over rolling ground. The canopy reaches the horizon, millions of plants with nothing stored for each one; the ground cover is drawn as far as it can be seen. Every plant has its own size, turn, age and rhythm, so neighbours never breathe or pulse in step. Near plants are drawn whole, further ones simpler, and far away many merge into one, so the forest still reads from kilometres up.

- **Walk**, **30 m**, **300 m**, **3 km**: stand on the ground in a gap between plants, or look down from that height. **Close**: a few low plants side by side, each in its own rhythm (try it with the Night scene).
- The bar counts the plants in the field, those in view (a merged plant counts for all it stands for) and those drawn, and shows the frame rate.
- With no world chosen, the field grows Second Earth's plants. Choosing another world grows that world's field.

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

## Screen sizes and layout

The Studio is designed for every width from **320 px** up, with safe-area insets (`env(safe-area-inset-*)` and `viewport-fit=cover`), no text smaller than **14 px**, no horizontal scrolling, and touch targets of at least **44 × 44 px** on small screens and touch devices. The 3D camera measures the visible panels dynamically and frames the plant (or review shelves) inside the open space between them.

| Viewport | Breakpoint rule | Field guide & Dials | Actions dock | Top toolbar | Grow / Review bar |
| --- | --- | --- | --- | --- | --- |
| **Wide desktop** | `> 1180 px` (and not short phone landscape) | Fixed rails: left guide `272 px` (`--left: 284 px`, 3-column family grid), right dials `296 px` (`--right: 308 px`, 3-column part grid) scrolling independently above the dock | Separate fixed box at the bottom right (`296 px` in Grow with Download GLB full-width above Save picture / Keep / Copy link / Copy code; single row in Review, with the Review bar stopping to its left) | Always expanded across the top of the clearing | Full row centered at the bottom |
| **Compact desktop & landscape tablet** | `901–1180 px` (height `> 540 px`) | Narrower fixed rails: left guide `220 px` (`--left: 232 px`, 2-column family grid), right dials `256 px` (`--right: 268 px`) above the dock; family description and keyboard hint text hide to keep space open | Fixed bottom-right box (`256 px` wide in both Grow and Review; Review actions wrap cleanly to stay clear of the Review bar) | Always expanded across the top, wrapping cleanly if needed | Full bar centered at the bottom, wrapping cleanly if needed |
| **Portrait tablet** | `701–900 px` wide and `> 540 px` tall (e.g. `744–834 px` iPads) | Full-height side drawers (`min(360 px, 50vw)`): **Families** slides in from the left, **Dials** from the right, one at a time. Swipe sideways, tap the plant, press `Close` or `Esc` to close; the plant refits into the remaining half | Single horizontal row in the bottom strip above the drawer buttons; hides and becomes `inert` while a side drawer is open so it never covers drawer controls | Folded into a **View** menu button at the top right; opens a scrollable overlay menu below it | Full Grow or wrapping Review bar centered at the bottom |
| **Portrait phone** | `320–700 px` wide (e.g. `360–430 px` phones) | Bottom sheets (`min(62dvh, 560 px)`) rising from the foot, one at a time, opened by **Families** and **Dials** buttons. Swipe down (from the header or top of scroll), tap the plant above, press `Close` or `Esc` to close; the plant refits above the open sheet. Sliders stack into two rows so the range track spans the full sheet width | Opened by the **Actions** button beside Families and Dials as a compact bottom action sheet (`min-height: 48 px` rows), mutually exclusive with the other drawers so it never covers their controls | Folded into the **View** menu button beside the plant name; tapping outside, `Close` or `Esc` dismisses it | Single-row Grow bar (**New species**, **Vary**, **Undo**, and a **More** menu for Anything, Redo, See 24 more, See variations) with zero horizontal scrolling down to `320 px`; Review bar wraps cleanly, with 1 column under `360 px` and 2 columns at `360–430 px` |
| **Landscape phone** | `≤ 960 px` wide and `≤ 540 px` tall in landscape (e.g. `568×320` to `932×430`) | Full-height side drawers (`min(340 px, 50vw)` left for Families, right for Dials) so the plant keeps the height of the screen; swipe sideways or tap the plant to close | Right-hand side drawer (`min(290 px, 46vw)`) opened from the **Actions** button, never overlapping Families or Dials | Folded into the **View** button on the same single top row as the truncated Latin name | Compact Grow/Review bar and drawer triggers sit side-by-side on one bottom row, hiding cleanly when a drawer opens |

### Touch and keyboard details

- Closed drawers and folded menus are marked `inert` so keyboard focus and screen readers never enter off-screen controls; opening a drawer moves focus into it and closing restores focus to the button that opened it.
- On narrow screens and touch pointers (`pointer: coarse`), form inputs use `16 px` text to avoid browser zoom on focus, and pin toggles and kept-plant remove buttons expand to `44 × 44 px` hit areas.
- The **Export 3D Asset** dialog rises from the bottom edge as a full-width sheet (`max-height: 90dvh`) with safe-area bottom padding on screens `≤ 700 px`.
