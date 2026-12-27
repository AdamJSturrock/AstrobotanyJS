# Astrobotany for Unity

Imports a plant kit from AstrobotanyJS as a prefab: a LOD Group, capsule colliders, a URP shader with wind and travelling light, and helpers for terrain trees and details.

> **Not yet run in Unity.** It was written without the editor at hand. The C# was compiled against hand-written copies of the Unity calls it uses, its kit reader was run on real kits, and the shader was compiled against small stand-ins for URP's own files. The wind formula was compared with the library's. Expect to fix something the first time, and please [say what](https://github.com/AdamJSturrock/AstrobotanyJS/issues).

## Install

1. Have a project with the Universal Render Pipeline, Unity 2022.3 or newer.
2. Window > Package Manager > + > Add package from disk, and pick `com.astrobotany.importer/package.json`. Unity fetches glTFast by itself.
3. Get a kit: in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/), Export > Unity 6 Kit with **bones off**, or `node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip`.
4. Tools > Astrobotany > Import a kit.
5. Drag the prefab from `Assets/Astrobotany/<name>/` into the scene, and turn on Bloom to see the glow spread.

## Use it

- **AstrobotanyPlant** on the prefab has wind, direction, glow and pulse. It writes to the shared materials, so every copy follows.
- **Terrain**: select the prefab, then Tools > Astrobotany > Add selected plants to terrain trees (or details, for small plants). Scatter terrain trees places 400 off the steep parts.
- **Grow inside Unity**: Tools > Astrobotany > Grow a plant. Needs [Node.js](https://nodejs.org) and a copy of AstrobotanyJS with `npm install` run in it once.

The shader is for URP only. In the Built-in and High Definition pipelines the GLB files still import, without this wind and light. Terrain trees may be drawn with Unity's own wind settings instead of these.
