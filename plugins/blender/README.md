# Astrobotany for Blender

Imports a plant kit from AstrobotanyJS: a collection for every level of detail, glowing and glass materials, wind you can turn up and down, collision capsules, and a tool that covers a surface with plants.

![A Bonelantern imported by this add-on, rendered in Cycles](screenshot.png)

**Run for real** in Blender 5.3.1 and 5.1.2 (as the `bpy` Python module, without a window). Not yet tried in 4.2 to 5.0, nor by clicking in the interface.

## Install

1. Zip the folder `astrobotany` (the one with `blender_manifest.toml` in it).
2. In Blender (4.2 or newer) open Edit > Preferences > Get Extensions, and choose Install from Disk in the menu at the top right. Pick the zip.
3. Get a kit: in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/), Export > Blender Kit with **bones off**, or `node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip`.
4. File > Import > Astrobotany kit (.zip).
5. Press Space to see it move. The Wind modifier has the strength, speed and direction.

## Use it

- **Levels**: `LOD0` shows, the others wait hidden in the outliner. Each collection says its triangles and how far away it takes over (`until`, metres).
- **Glow**: the node named Glow in each material. Its light travels along the plant by itself.
- **Scatter**: select a mesh, then the Astrobotany tab in the sidebar (N) > Scatter on the active object. The copies are instances; all the dials are on the modifier.
- **Grow inside Blender**: with [Node.js](https://nodejs.org) and a copy of AstrobotanyJS (`npm install` run in it once), set its folder in the add-on's preferences and use Grow a plant. Blender waits while it grows, ten to thirty seconds.

A kit with bones keeps its own clip instead of the wind modifier; a baked loop is left out, since the modifier does that work. What does not come along: breathing, beating heads and flinching; for those export a GLB with its loop.
