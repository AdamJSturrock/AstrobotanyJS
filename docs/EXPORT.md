# Export

[← README](../README.md) · [All docs](README.md)

Take a plant to another engine or tool. Use the **Export 3D** button in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) (or press `E`), or the functions in `astrobotanyjs/three/export`.

## Formats

| Format | Good for | Holds |
| --- | --- | --- |
| GLB, glTF | Most engines and viewers | Bones or baked movement, textures, colliders |
| FBX 7.4 | Tools that want FBX | Bones, optional textures and colliders |
| OBJ + MTL | Almost any 3D tool | A still plant with baked textures |
| USDZ | AR on iPhone and iPad | A still plant |
| PLY, STL | Mesh tools, 3D printing | A still mesh; PLY keeps its colours |
| LOD bundle | Games | Several GLBs, from fine to light |
| Engine kit | Blender, Godot, Unity, Unreal Engine, three.js | A GLB with import scripts and shaders |
| Sprite sheets | 2D games | Moving pictures. Studio only |

Baked textures are base colour, emissive, normal, and ORM (occlusion, roughness and metal in one picture).

## Bones or baked movement

- **Bones** (`rig: true`): real branches that bend apart, and a looping **Wind** clip fitted to the plant's own movement. Best for games.
- **Baked movement** (the default): the plant's exact motion as morph targets. It looks closest to the live plant, but the files are larger.

The Studio's **Bones** and **Colliders** buttons show what you will get.

## From code

This runs in node as well as in the browser:

```js
import { writeFileSync } from 'node:fs'
import { exportGLB } from 'astrobotanyjs/three/export'

const blob = await exportGLB({ family: 'netwood', seed: 25 }, { detail: 0.2, rig: true, triangles: 20000 })
writeFileSync('netwood.glb', Buffer.from(await blob.arrayBuffer()))
```

- `triangles` sets a limit, as in [Plants in games](GAMES.md#set-a-triangle-limit).
- `cards: true` writes a [card plant](GAMES.md#card-plants).
- [examples/grow-glb.mjs](../examples/grow-glb.mjs) writes several plants in one go.

Every exporter and option: [Downloads](API.md#downloads).

## What a file cannot hold

- Light that travels along the stems. The glow is steady in a file.
- Tumbling, wandering and other movement of the whole plant. Move the object in your engine.
- Touch, seasons and footsteps. They need our shader.

## Plugins for engines

Four plugins read an engine kit and set up its levels, wind, glow and collision: [Engine plugins](ENGINES.md) says which of them have been run.

## From another program

`npm run bridge` starts a small server on your own computer that other programs can ask for plants: see [Local Bridge](API.md#local-bridge-npm-run-bridge).

## Spawn

`npm run build:spawn` makes a mod for Spawn. Nobody has tried it on Spawn itself yet: see [Spawn](SPAWN.md).

## Licence of your files

You can use exported plants in free and commercial projects. Include the [MIT licence](../LICENSE) with any plant files you pass on.
