# Engine plugins

[← README](../README.md) · [All docs](README.md)

One file, the **engine kit** (a `.zip`), and four plugins that read it: [Godot](../plugins/godot/README.md), [Unity](../plugins/unity/README.md), [Unreal Engine](../plugins/unreal/README.md) and [Blender](../plugins/blender/README.md). None of them is in a store yet: copy them from [plugins/](../plugins/).

## What works where

| | Godot 4 | Unity (URP) | Unreal Engine 5 | Blender |
| --- | --- | --- | --- | --- |
| Levels of detail | by distance | LOD Group | in the mesh, by size | a collection each |
| Wind | shader | shader | material | geometry nodes |
| Travelling light | shader | shader | material | shader nodes |
| Glass and thin leaves | yes | yes | yes | yes |
| Collision capsules | yes | yes | yes | as wire objects |
| Many plants | scatter node | terrain trees and details | foliage type | scatter tool |
| Growing inside it | dock | window | Python | operator |
| Kits with bones | plays the clip | meshes and skeleton, clip not set up | refused | keeps the clip |

## What was tested

On 27 December 2026, on Linux without a graphics card:

| | Run in the program itself | Checked in other ways | Not tried |
| --- | --- | --- | --- |
| Godot | 4.4.1: import in the editor, levels, capsules, shaders drawn in Forward+, scatter of 300 plants, kits with bones | the wind and light formulas against the library's | clicking through the dock, growing from the dock, Mobile and Compatibility renderers, frame rates, other versions |
| Blender | 5.3.1 and 5.1.2 as a Python module: import, wind, Cycles picture. In 5.3.1 also growing and kits with bones; the extension passes Blender's own check | the wind of every vertex against the library: within 0.1 mm | clicking in the interface, Eevee, 4.2 to 5.0 |
| Unity | **not yet run in Unity** | C# compiled against hand-written stand-ins for Unity's classes; kits read by its reader; shader compiled against stand-ins for URP; wind and light formulas against the library's | everything in the editor |
| Unreal | **not yet run in Unreal** | every class and call looked up in a listing of the 5.6 Python API; kits read by its reader; material code compiled as HLSL; wind and light formulas against the library's | everything in the editor |

## Get a kit

- **In the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/)**: Export, one of the four engine kits, levels of detail on, bones off. Any of the four works in any plugin.
- **From the command line**, in a copy of this repository with `npm install` run in it once:

```sh
node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip
node tools/engine-kit.mjs --say "a glowing bell tree" --triangles 60000 --out bells.zip
node tools/engine-kit.mjs --help
```

Leafy trees need more triangles than the 24,000 it starts from, or they lose leaves: give them 60,000 or more, and `--cards` for a farthest level of leaves on cards. The plugins can run this for you when [Node.js](https://nodejs.org) is installed, and say what to do when it is not.

- **From code**: `exportEngineKit(genome, { engine: 'any', lods: true, rig: false, animate: false })`, see [Downloads](API.md#downloads).

## The kit

A zip of plain files, no folders:

| File | What it is |
| --- | --- |
| `kit.json` | the page of facts below |
| `<stem>.glb`, `<stem>_LOD1.glb`, `<stem>_LOD2.glb` | the levels, with their pictures inside: `baseColor`, `emissive`, `orm` (occlusion, roughness, metal) and, on some levels, `normal` |
| `colliders.json` | capsules: `start`, `end`, `center`, `axis`, `radius`, `height` (round ends included), metres |
| `genome.json` | the plant itself; AstrobotanyJS grows it again from this |
| `plant.json` | only when asked for: what it releases, what can be picked, how it behaves |

Kits made for one engine also hold that engine's loose scripts. The plugins ignore them.

### kit.json, version 1

| Field | Meaning |
| --- | --- |
| `format`, `version` | `"astrobotany-kit"`, `1`. New fields may be added without a new version. When a field changes its meaning the version goes up, and a plugin refuses a version it does not know |
| `name`, `latin`, `family`, `seed`, `stem` | what it is, and the start of its file names |
| `height`, `reach`, `bounds` | metres. Right-handed, +Y up, the foot at the origin |
| `lods` | nearest first: `file`, `triangles`, `screenHeight` (used while the plant is taller than this share of the screen), `until` (the same as a distance in metres, for a 60 degree view; 0: to the end), and on card levels `cards` and `alphaCutoff` |
| `colliders`, `genome`, `plant`, `cards` | file names, or `null` |
| `moves` | `shader` (the engine's wind shader), `bones` (a skeleton with a clip) or `shapes` (a baked loop as shape keys: the plugins take it out and use the wind shader) |
| `clips` | their names |
| `vertex` | which UV set holds which number, see below |
| `wind` | `water` (1 in water, 0 in air), `swing`, `restless`, `wave`, `signal` |
| `glow` | how the light travels: shares `run`, `dots`, `ring`, `spark`, and `signal` (speed), `train`, `sharp`, `throb`, `tempo` |
| `materials` | the names of thin and glass materials |

### The wind numbers

Custom vertex attributes are lost in most engines, so the levels carry them as UV sets:

| Number | Where | Meaning |
| --- | --- | --- |
| flex | `TEXCOORD_1.x` | how far up the plant: 0 rooted, 1 at the crown |
| beat | `TEXCOORD_1.y` | the rhythm of its stem |
| swing | `TEXCOORD_2.x` | how far this part swings; times `wind.swing` it is metres |
| phase | `TEXCOORD_2.y` | the rhythm of this part |
| along | `TEXCOORD_3.x` | how far along the part: 0 where it is attached, 1 at its tip |

glTF's v runs down; Unity and Blender turn it over, so read `1 - y` there. The formula is `sway()` and the light `signal()` in [src/motion.js](../src/motion.js). Written out for shaders: [Godot](../plugins/godot/addons/astrobotany/sway.gdshaderinc), [HLSL](../plugins/unity/com.astrobotany.importer/Runtime/Shaders/AstrobotanySway.hlsl).

`whatIsWrong(kit, fileNames)` checks a page and `readZip(bytes)` opens a kit, both from `astrobotanyjs`.

## What stays behind

Breathing, beating heads, opening flowers, flinching at a touch, seasons and growth are not in the engines' wind shaders. A GLB exported with its loop or bones holds some of them: see [what comes into which file](EXPORTS.md).
