# The Studio

The Studio grows plants in the browser: pick a family, press Space for a new species, turn every dial, and judge dozens of plants side by side. Open it at [adamjsturrock.github.io/astrobotanyjs](https://adamjsturrock.github.io/astrobotanyjs/) in a current Chrome, Edge or Safari, or run your own copy with `npm install` and `npm run dev` (then open `http://localhost:5190`).

It has two modes: **Grow**, one plant at a time, and **Review**, shelves of plants to compare.

## Keyboard

Keys do nothing while you type in a box or a menu, or while Cmd or Ctrl is held.

| Key | Grow | Review |
| --- | --- | --- |
| Space | New species | |
| A | Anything: a plant of any family | |
| V | Vary: the same plant with its dials nudged | |
| Z | Undo (a hundred steps) | |
| Shift Z | Redo | |
| K | Keep the plant on the shelf | |
| G, W, B | Mark the plant Good, Weak or Broken (again to clear) | Mark the selected plant |
| Arrow keys | | Move the selection |
| Enter | | Open the selected plant in Grow |
| R | | New seeds |
| Esc | Go to Review | Back to Grow |
| N | Next scene: Studio, Night, Reef, Dusk | Next scene |
| P | Pause or play every plant | Pause or play |

## Mouse and touch

- **Drag** to turn round the plant, **scroll** or pinch to come closer, **right-drag** to slide. A click stops the slow turn.
- **Move the pointer over the plant** and it feels you: shy plants flinch and flare, bold ones lean towards you, and the shyest pull down into the ground. Across the ground the pointer leaves **footsteps** that light the low plants and fade.
- On a dial: drag, type an exact number in its box, or **double-click** to put it back to the family's usual value.
- In Review: scroll or drag to move along the shelves, point at a plant to select it, click it to open it in Grow.

## The panels

### Field guide (left)

- **Grow / Review** switches mode.
- **World** chooses a planet: one of the named worlds or a random one. Everything you grow then comes from that world, in its colours and under its sky, and the guide shows only the families that live there. "Any world" goes back to every family in any colours.
- **Search** finds families by name, by what they answer to on Earth, by habitat or by their description.
- **Families**, grouped by habitat, each with its picture. Click one to grow it. A small bar under a family shows how many of its plants you have marked good, weak and broken.

### Toolbar (top)

- **Scene**: Studio, Night, Reef (everything under water) and Dusk; and World, the chosen planet's own sky, when a planet is picked.
- **Show**: Full; Clay, plain grey to judge shape; Light, only the plants' own light; Outline, a dark shape on pale ground.
- **Detail** (Grow): Hero, Game, Field or Far. The plant regrows with fewer or more triangles.
- **Camera** (Grow): stand in front, to the side, above, below, or close up.
- **Conditions**: Current (strength of the wind or water), Speed (of all movement), Glow (brightness of the plants' light), Travelling light (0 makes the light steady), and Ground (Grow): lower it to see what grows below the ground.
- **Pause** (P), and **Step** while paused to move a tenth of a second at a time.
- **Turn**: the slow turn round the plant. **Person**: a 1.8 m figure beside the plant, for scale.

### Name (top)

The plant's Latin and common names, its family, what the family is, and **Good**, **Weak** and **Broken** to judge it.

### Editor (right)

- A line with the plant's triangles, height and seed.
- **Shape, Heads, Covering, Second growth, Roots**: pictures of the parts the plant can use (skeleton, stem, heads, covering, second growth, roots) and every dial of each group, with Height under Shape. Families with an anatomy of their own show only the dials that family reads.
- **Life, Light, Movement**: how the plant lives. Breathing, heartbeat, throb, restlessness, shyness and the rim wave; how its light travels; and, for plants without roots, floating, wandering, tumbling and spinning.
- **Colour**: palettes, Hue, and the skin's Markings.
- **Age and season**: Age (sprout to grown), Season (Flush, Bloom, Spore, Dormant and round again), **Watch it grow**, and a button for each season.
- Each group has a **pin** that holds the whole group when you grow a new species, and **Re-roll** to redraw that group alone. Each dial and part has its own pin too.
- **Download GLB**: the plant at the chosen Detail, with its own movement as a looping animation that plays in Blender, Godot, Unity or any glTF viewer. Choose Game or Field detail for a lighter file. **Save picture**: the view as a PNG. **Copy link**: a link that opens this plant. **Copy code**: the JavaScript that grows it.

### Grow bar (bottom)

- **New species** (Space): a new species of the same family, or of the chosen world. Pinned dials and groups stay as they are.
- **Anything** (A), **Vary** (V), **Undo** (Z), **Redo** (Shift Z), **Keep** (K).
- **See 24 more**: Review with 24 more of this family. **See variations**: Review with variations of this plant.

### Shelf (bottom)

The plants you kept, up to 24, saved in this browser. Click one to bring it back, **Drop** to remove it.

### Review

- **What to review**: this world's plants, one of every family, one family, variations of the plant you were editing, anything at all, crosses between species, or the plants you marked weak, broken or good.
- **How many**: 12, 24, 48 or 96 plants. **New seeds** (R) grows another set.
- Every plant stands at the same size in the same light, with its name, height and family, and **Good**, **Weak** and **Broken**. Marking one weak or broken asks what is wrong.

Your marks are saved in this browser. On your own copy (`npm run dev`) they are also written, one per line, to `review/verdicts.jsonl`.

## Links

The address remembers what is on screen, so a link opens the same view. After the `#`:

| Part | Opens |
| --- | --- |
| `g=...` | The exact plant, as Copy link writes it |
| `seed=7&family=netwood` | Species 7 of a family (the family is optional) |
| `world=Ice moon` or `world=random:42` | A planet, by name or as a random planet's seed |
| `scene=Night` | A scene: Studio, Night, Reef or Dusk |
| `review=all&family=netwood` | Review: `world`, `all`, `family`, `vary`, `mix`, `cross`, `weak` or `good` |
