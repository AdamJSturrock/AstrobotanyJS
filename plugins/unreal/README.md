# Astrobotany for Unreal Engine

Imports a plant kit from AstrobotanyJS as a static mesh with its levels of detail, capsule collision, materials with wind (World Position Offset) and travelling light, and a foliage type. Python only: nothing to compile.

> **Not yet run in Unreal.** It was written without the editor at hand. Every Unreal class and function it calls was looked up in a published listing of the 5.6 Python API, its kit reader was run on real kits, and the code it puts in the materials was compiled as HLSL and compared with the library's wind. Expect to fix something the first time, and please [say what](https://github.com/AdamJSturrock/AstrobotanyJS/issues).

## Install

1. Copy the folder `Astrobotany` into your project's `Plugins` folder (make it if there is none). Unreal 5.4 or newer is meant.
2. Open the project. In Edit > Plugins, check that Astrobotany is on; it switches on Python and Interchange too. Restart if asked.
3. Get a kit: in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/), Export > Unreal Engine 5 Kit with **bones off**, or `node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip`.
4. Put the zip in a folder called `AstrobotanyKits` in your project, and choose Tools > Astrobotany > Import new plant kits.
5. Drag `SM_<name>` from `Content/Astrobotany/<name>/` into the level.

## Use it

- **Foliage**: drag `FT_<name>` into Foliage mode and paint. In a PCG graph, give the Static Mesh Spawner the same mesh.
- **Dials**: the material instances have `strength`, `speed`, `Direction` (radians), `Glow` and `pulse`.
- **Python**: `import astrobotany; astrobotany.import_kit(r"C:/kits/skybell.zip")`.
- **Grow inside Unreal**: `astrobotany.grow("skybell", 7, r"C:/AstrobotanyJS")`. Needs [Node.js](https://nodejs.org) and a copy of AstrobotanyJS with `npm install` run in it once. The editor waits while it grows.

Kits with bones are refused for now: the wind here is in the material. A baked loop in the kit is left out for the same reason. Leave Nanite off for these meshes, or check that wind still moves them.
