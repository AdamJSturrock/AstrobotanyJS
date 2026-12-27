# Astrobotany for Spawn

COUNT kinds of alien plants: trees, corals, blooms, grasses and stranger things. Each is grown in the game from a seed, so no two need be the same. They sway, breathe, beat and glow, light travels along their stems, and trunks stop players.

## Use the menu

Press B, or the Plants button. Search ("oak", "jelly", "vine") or pick a shelf, choose a plant, then click the ground to place it. The bar sets its form, colours, seed, height and turn. "Remove a plant" takes one away. People who build the game also get "Save to game", which writes the garden into `astrobotany-garden.yml` in your game.

## Use it in your own code

    tree: { at: [1, 0, 0, -10], size: [1, 1, 1], passable: true, mods/astrobotany/tree: { model: EXAMPLE, seed: 25 } }

- `model`: the number from `mods/astrobotany/models.md`. `variant`: its form, 0 for what the seed gives. `colour`: a set of colours, 0 for its own. `seed`: any number up to 65,535.
- `size` scales it: `[2, 2, 2]` is twice as tall. Keep `passable: true` on plants. The mod stops players at the trunk.
- Use a few seeds for each kind in a forest. Plants with the same numbers share their shape, which keeps it fast.
- A thing with a `wind` field `{ x, z }` in meters a second sets the breeze.

## Settings

`mods/astrobotany/settings.js` says who may open the menu, with which key, how many plants may be placed and how bright they glow.

A world holds up to 96 different plants at once (48 on phones), counting each kind, form, colour and seed. Any number of copies can share them.

Made with AstrobotanyJS, MIT licence: https://github.com/AdamJSturrock/AstrobotanyJS
The menu and the way plants are placed and saved are adapted from TreeGen by SamG-Coder, MIT licence: https://github.com/SamG-Coder/ProcThreeTree
