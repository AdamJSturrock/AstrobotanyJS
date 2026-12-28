# Alien ground

[← README](../README.md) · [Docs](README.md)

Every planet grows its own ground: 35 kinds, painted from the star, the water, the heat and the metals of the world they lie on. Walk on them in [examples/ground.html](../examples/ground.html), and take the textures home from there.

```js
import { bakeGround, groundOf, groundZip, PLANETS } from 'astrobotanyjs'

const recipe = groundOf(PLANETS['Lava world'], { kind: 'emberveil' })       // or leave kind out: the planet chooses
const zip = await groundZip(bakeGround(recipe, { size: 2048 }), { engine: 'unreal' })
```

## The kinds

| Name in code | Ground | What it is | One tile |
| --- | --- | --- | --- |
| `glowclay` | Cracked glowing clay | Baked plates have parted here and there, and the heat lies deep in the gaps | 5 m |
| `crystalsand` | Crystal sand | Dunes of ground gem: fine and pale on the crests, coarse and glinting where the wind has been | 6 m |
| `breathmoss` | Breathing moss | Deep cushions that rise and fall over black wet earth, one or two of them another colour | 5 m |
| `lumice` | Ice over light | Great clear plates with something shining far below, wind-packed snow lying across them | 6 m |
| `peat` | Peat | Hummocks of old leaves and new moss standing in still black water | 5.5 m |
| `basalttiles` | Basalt tiles | The tops of six-sided columns, broken down in steps, rain standing in the low ones | 6 m |
| `veinflesh` | Flesh with veins | Long muscles under wet skin, a few great veins, and pale sinew where the bundles meet | 5 m |
| `saltpolygon` | Salt polygons | A dried sea draws its own map: pressed-up ridges, smooth pans, and the last of the brine | 7 m |
| `slimefilm` | Slime film | Damp rock, and over it a slow sheet of slime with thick lobes at its front | 5 m |
| `emberash` | Ash with embers | Drifts of ash, soft as snow, over charred timbers that are still alight inside | 5 m |
| `combcrust` | Honeycomb crust | A smooth wax skin, worn through in places to the cells beneath; some still hold their light | 4.5 m |
| `fungalmat` | Fungal mat | Black earth, and pale fans of thread that spread, thin out and are lost in it | 5 m |
| `metalscale` | Metal scale | Plates of living metal on slow swells, bright where they rub, tarnished where they do not | 4 m |
| `tar` | Tar | Still black pools, ropes where it last moved, and a crust of dust that sags and drowns | 5.5 m |
| `biosilt` | Biolume silt | Soft mud with the tide just gone: still pools, fading ripples, and one lit trail | 5.5 m |
| `scalehide` | Scaled hide | The skin of something very large: broad folds, great scales on their backs, beads in the creases | 5 m |
| `lichenpave` | Lichen pavement | Worn slabs of bare rock, earth in the joints, and old rosettes of lichen on their weather side | 6 m |
| `rootcarpet` | Root carpet | Old roots as thick as a leg, lesser ones threading between, earth and moss filling what is left | 5 m |
| `sporedust` | Spore dust | Velvet drifts, deep and quiet, with puffballs crowding in the lee | 5.5 m |
| `goo` | Goo | Something thick and clear that slumped here and settled: broad lobes, still pools, a few trapped bubbles | 5 m |
| `litter` | Fallen leaves | What the plants let go of: drifts of curled leaf over black humus | 4 m |
| `bonegravel` | Bone gravel | Dark river gravel, and out of it the ribs, knuckles and long bones of something enormous | 5 m |
| `coralrubble` | Coral rubble | A broken reef: staghorn heaped on brain coral, white sand between, and a few pieces still alive | 4 m |
| `glassshingle` | Glass shingle | Slabs of coloured glass heaped in drifts, light caught in their broken edges, on glass worn to sand | 4.5 m |
| `hoarfrost` | Hoarfrost | Black frozen ground, still and polished, with ferns of frost a hand long creeping out of every crack | 4 m |
| `emberveil` | Fire under ash | An unbroken blanket of ash, thin as cloth in places, and the whole hearth glowing up through it | 5.5 m |
| `saltpan` | Salt pan plates | Plates of salt that dried from the top, curled, and slid over one another; still brine in the gaps | 6 m |
| `oilmud` | Oil-film mud | Slick dark mud, and on every still place a skin of oil that turns the light to colours | 5 m |
| `crystalscree` | Crystal scree | A mountain of broken crystal come to rest: fist-sized points over splinters over dust, some still lit inside | 4.5 m |
| `sporecarpet` | Spore carpet | A deep pile of pinhead caps, brushed one way by the wind, with rings that light up as they ripen | 4 m |
| `chitinplate` | Chitin plates | Lacquered armour, plate lapped over plate, ridged and pitted, soft lit skin in the seams | 5 m |
| `rimpools` | Terrace pools | Hot springs building their own stairs: thin scalloped rims, still water behind each, colours for its heat | 7 m |
| `obsidian` | Obsidian flow | Black glass that poured, folded and snapped; every break a ring of ripples, pumice blown into the lows | 5 m |
| `agatefloor` | Agate floor | Stone polished by ages of sand until its rings show, and hollows where crystals grew inward | 5 m |
| `silkfloor` | Silk floor | Sheets of old web drawn tight from stone to stone, dew along the threads, dark funnels between | 4.5 m |

## Textures for your engine

Every map repeats without a seam. The site and `groundZip(maps, { engine })` name and pack them like this:

| `engine` | Files | Good to know |
| --- | --- | --- |
| `any` | `kind-colour`, `-normal`, `-roughness`, `-height`, `-occlusion`, `-metal`, `-glow` | One map a file |
| `unity` | `Name_BaseMap`, `_NormalMap`, `_MaskMap`, `_HeightMap`, `_EmissionMap` | The mask holds metallic, occlusion, detail and smoothness |
| `unreal` | `T_Name_BC`, `_N`, `_ORM`, `_H`, `_E` | Normals are DirectX style already; ORM is occlusion, roughness, metallic |
| `godot` | `kind_albedo`, `_normal`, `_roughness`, `_metallic`, `_ao`, `_height`, `_emission` | One file for each slot of StandardMaterial3D |
| `blender` | `Name_Base_Color`, `_Normal`, `_Roughness`, `_Metallic`, `_Displacement`, `_AO`, `_Emission` | Node Wrangler wires them up |

Heights are 16 bit where the engine reads that (Godot gets 8). README.txt in the zip gives the import settings, the width of a tile and the height of its relief.

## In three.js

[API.md](API.md#ground-and-roots) has the whole of it: `groundMaterial` lays several kinds over a terrain by slope, wetness and patches, with relief that stands up, roots that carry light, and spills that soak in.

Ground that gives way under feet, wheels and fingers, each kind in its own way: [PRESS.md](PRESS.md).
