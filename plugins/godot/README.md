# Astrobotany for Godot 4

Imports a plant kit from AstrobotanyJS as a scene: levels of detail by distance, collision capsules, shaders with wind, travelling light and glass, and a scatter node that draws hundreds of plants with MultiMesh.

![Plants imported by this addon and scattered, in Godot 4.4.1](screenshot.png)

**Run for real** in Godot 4.4.1 on Linux: the import inside the editor (without a window), the scenes, the scatter node, and the picture above in the Forward+ renderer, on a computer without a graphics card. The dock has not been clicked by hand, and frame rates have not been measured. Newer Godots and the Mobile and Compatibility renderers have not been tried.

## Install

1. Copy `addons/astrobotany` into your project's `addons` folder. Godot 4.4 or newer.
2. Project > Project Settings > Plugins: switch Astrobotany on. A dock appears at the lower left.
3. Get a kit: in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/), Export > Godot Kit with **bones off**, or `node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip`.
4. In the dock choose Import a kit. It takes about ten seconds.
5. Drag `res://astrobotany/<name>/<name>.tscn` into your scene. Switch on Glow in a WorldEnvironment to see the light spread.

## Use it

- **The plant's dials** (select it): wind, wind direction, glow and pulse. They reach every copy that shares its materials.
- **Scatter**: add an `AstrobotanyScatter` node, put plant scenes in Plants, press Scatter. It stands plants on whatever collision is under it, off the steep parts, in chunks that change level by distance.
- **From code**: `var made: Dictionary = await AstrobotanyKit.import_zip("/path/kit.zip")`, then `load(made["scene"])`.
- **Grow inside Godot**: with [Node.js](https://nodejs.org) and a copy of AstrobotanyJS (`npm install` run in it once), set Editor Settings > Astrobotany > Tool Folder and use Grow it.

UV2 holds the wind, so do not let Godot unwrap these meshes for lightmaps. A kit with bones plays its Wind clip instead of using the shader.
