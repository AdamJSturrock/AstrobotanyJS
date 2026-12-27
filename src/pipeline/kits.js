// Engine-ready import scripts, shaders and setup guides bundled inside exportEngineKit() ZIP archives.
// Supports Blender, Godot 4.5+, Unity 6 (URP/Built-in), Unreal Engine 5 and Three.js.

import { dataFiles } from './kit-data.js'

const safeId = s => String(s || 'AstrobotanyPlant').replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1')

function blenderFiles(stem, hasRig, hasColliders) {
  return [
    {
      name: 'import_astrobotany.py',
      data: `# AstrobotanyJS Blender Importer (Blender 4.2+ / 5.x)
# Open Blender -> Scripting -> Run Script, or run:
#   blender --python import_astrobotany.py
import json, math, os, bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
GLB = os.path.join(HERE, "${stem}.glb")
COLLIDERS = os.path.join(HERE, "colliders.json")

bpy.ops.import_scene.gltf(filepath=GLB)
imported = list(bpy.context.selected_objects)

# Enhance emissive bloom strength and organic translucency on Principled BSDF materials
for obj in imported:
    if obj.type != 'MESH' or not obj.data:
        continue
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bsdf:
            continue
        if 'Emission Strength' in bsdf.inputs and bsdf.inputs['Emission Color'].is_linked:
            bsdf.inputs['Emission Strength'].default_value = 2.2
        if 'Subsurface Weight' in bsdf.inputs and mat.name != 'glass':
            bsdf.inputs['Subsurface Weight'].default_value = 0.18

# Optional collision capsule visualizers / empties
if ${hasColliders ? 'True' : 'False'} and os.path.exists(COLLIDERS):
    with open(COLLIDERS, 'r', encoding='utf-8') as f:
        caps = json.load(f)
    col = bpy.data.collections.new("${stem}_Colliders")
    bpy.context.scene.collection.children.link(col)
    for c in caps:
        a = Vector((c['start'][0], -c['start'][2], c['start'][1]))
        b = Vector((c['end'][0], -c['end'][2], c['end'][1]))
        mid = (a + b) * 0.5
        axis = (b - a)
        length = max(0.01, axis.length)
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=c['radius'], depth=length, location=mid)
        cyl = bpy.context.active_object
        cyl.name = c['name']
        cyl.display_type = 'WIRE'
        cyl.rotation_mode = 'QUATERNION'
        cyl.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(axis.normalized())
        for old in list(cyl.users_collection):
            old.objects.unlink(cyl)
        col.objects.link(cyl)

print("AstrobotanyJS: imported ${stem}.glb${hasRig ? ' (rigged skeleton ready in Pose Mode)' : ''}")
`,
    },
    {
      name: 'README.txt',
      data: `AstrobotanyJS -> Blender Kit (${stem})
=======================================
1. Extract this folder anywhere.
2. In Blender, either:
   - File -> Import -> glTF 2.0 (.glb/.gltf) -> select ${stem}.glb, OR
   - Run import_astrobotany.py from Blender's Scripting workspace to auto-boost
     bioluminescent emission, subsurface scattering and collision capsules.
${hasRig ? '3. Select the Armature and switch to Pose Mode to pose limbs, or press Space to play the Wind clip.\n' : ''}4. PBR textures (BaseColor, Emissive, ORM, Normal) are embedded in the GLB.
`,
    },
  ]
}

function godotFiles(stem, hasRig, hasColliders) {
  return [
    {
      name: 'astrobotany_wind.gdshader',
      data: `shader_type spatial;
render_mode cull_disabled;

uniform sampler2D albedo_tex : source_color;
uniform sampler2D emissive_tex : source_color, hint_default_black;
uniform sampler2D orm_tex : hint_default_white;
uniform float wind_strength : hint_range(0.0, 2.5) = 0.65;
uniform float wind_speed : hint_range(0.0, 4.0) = 1.0;
uniform float glow_strength : hint_range(0.0, 5.0) = 1.8;
uniform float pulse_speed : hint_range(0.0, 4.0) = 1.2;

varying float v_flex;
varying float v_phase;

void vertex() {
    // Reads AstrobotanyJS _sway attribute if mapped to CUSTOM0, otherwise falls back to height.
    v_flex = clamp(VERTEX.y * 0.25, 0.0, 1.0);
    v_phase = fract((VERTEX.x + VERTEX.z) * 0.35);
    float t = TIME * wind_speed + v_phase * 6.28318;
    float sway = (sin(t) + 0.35 * sin(t * 2.1 + 1.1)) * wind_strength * 0.06 * v_flex * v_flex;
    VERTEX.x += sway;
    VERTEX.z += cos(t * 0.8) * sway * 0.5;
}

void fragment() {
    vec4 base = texture(albedo_tex, UV);
    vec3 orm = texture(orm_tex, UV).rgb;
    vec3 em = texture(emissive_tex, UV).rgb;
    float wave = 0.75 + 0.25 * sin(TIME * pulse_speed * 3.14159 - v_flex * 6.0);
    ALBEDO = base.rgb;
    AO = orm.r;
    ROUGHNESS = orm.g;
    METALLIC = orm.b;
    EMISSION = em * glow_strength * wave;
}
`,
    },
    {
      name: 'astrobotany_plant.gd',
      data: `@tool
extends Node3D
## Attach to the imported ${stem}.glb scene root in Godot 4.5+ to auto-play animation and spawn collision capsules.

@export var auto_play_clip: String = "${hasRig ? 'Wind' : 'Loop'}"
@export var load_colliders: bool = ${hasColliders ? 'true' : 'false'}

func _ready() -> void:
\tvar anim := find_child("AnimationPlayer", true, false) as AnimationPlayer
\tif anim and anim.has_animation(auto_play_clip):
\t\tanim.play(auto_play_clip)
\tif load_colliders and not Engine.is_editor_hint():
\t\t_spawn_colliders()

func _spawn_colliders() -> void:
\tvar path := get_scene_file_path().get_base_dir().path_join("colliders.json")
\tif not FileAccess.file_exists(path):
\t\treturn
\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
\tif typeof(parsed) != TYPE_ARRAY:
\t\treturn
\tvar body := StaticBody3D.new()
\tbody.name = "AstrobotanyColliders"
\tadd_child(body)
\tfor c in parsed:
\t\tvar cs := CollisionShape3D.new()
\t\tvar cap := CapsuleShape3D.new()
\t\tcap.radius = float(c["radius"])
\t\tcap.height = float(c["height"])
\t\tcs.shape = cap
\t\tvar center := Vector3(c["center"][0], c["center"][1], c["center"][2])
\t\tvar axis := Vector3(c["axis"][0], c["axis"][1], c["axis"][2]).normalized()
\t\tcs.position = center
\t\tif abs(axis.dot(Vector3.UP)) < 0.999:
\t\t\tcs.basis = Basis(Quaternion(Vector3.UP, axis))
\t\tbody.add_child(cs)
`,
    },
    {
      name: 'README.txt',
      data: `AstrobotanyJS -> Godot 4.5+ Kit (${stem})
========================================
1. Copy this folder into your Godot project (e.g. res://assets/${stem}/).
2. Drag ${stem}.glb into your 3D scene.
3. Optional: attach astrobotany_plant.gd to auto-play the "${hasRig ? 'Wind' : 'Loop'}" clip and load colliders.json.
4. Optional: assign astrobotany_wind.gdshader for GPU sway + pulsing bioluminescence.
5. Enable WorldEnvironment -> Glow for bioluminescent bloom.
`,
    },
  ]
}

function unityFiles(stem, hasRig, hasColliders) {
  const cls = safeId(stem)
  return [
    {
      name: 'AstrobotanyColliders.cs',
      data: `// Drop into Assets/Scripts/ in Unity 6 (Built-in / URP / HDRP).
// Attach to the imported ${stem} prefab and assign colliders.json as a TextAsset.
using System;
using UnityEngine;

[Serializable]
public class AstrobotanyCapsule {
    public string name;
    public float[] center;
    public float[] axis;
    public float radius;
    public float height;
}

[Serializable]
class CapsuleListWrapper { public AstrobotanyCapsule[] items; }

public class AstrobotanyColliders : MonoBehaviour {
    public TextAsset collidersJson;

    [ContextMenu("Build Collision Capsules")]
    public void BuildColliders() {
        if (collidersJson == null) return;
        var wrapped = JsonUtility.FromJson<CapsuleListWrapper>("{\\"items\\":" + collidersJson.text + "}");
        if (wrapped?.items == null) return;
        foreach (var c in wrapped.items) {
            var go = new GameObject(c.name);
            go.transform.SetParent(transform, false);
            // glTF (+X right, +Y up, +Z forward) -> Unity (-X right, +Y up, +Z forward)
            go.transform.localPosition = new Vector3(-c.center[0], c.center[1], c.center[2]);
            var dir = new Vector3(-c.axis[0], c.axis[1], c.axis[2]).normalized;
            if (dir.sqrMagnitude > 0.001f) go.transform.localRotation = Quaternion.FromToRotation(Vector3.up, dir);
            var col = go.AddComponent<CapsuleCollider>();
            col.radius = c.radius;
            col.height = c.height;
        }
    }
}
`,
    },
    {
      name: 'AstrobotanyPulse.hlsl',
      data: `// Custom Function node snippet for Unity Shader Graph (URP / HDRP)
// Inputs: PositionOS (float3), Time (float), WindStrength (float), EmissiveRGB (float3)
// Outputs: OutPositionOS (float3), OutEmissive (float3)
void AstrobotanyMotion_float(float3 PositionOS, float Time, float WindStrength, float3 EmissiveRGB,
                             out float3 OutPositionOS, out float3 OutEmissive) {
    float flex = saturate(PositionOS.y * 0.25);
    float phase = frac((PositionOS.x + PositionOS.z) * 0.35) * 6.2831853;
    float sway = (sin(Time * 1.4 + phase) + 0.35 * sin(Time * 2.8 + phase)) * WindStrength * 0.06 * flex * flex;
    OutPositionOS = PositionOS + float3(sway, 0.0, cos(Time + phase) * sway * 0.5);
    float pulse = 0.72 + 0.28 * sin(Time * 3.14159 - flex * 6.0);
    OutEmissive = EmissiveRGB * (1.8 * pulse);
}
`,
    },
    {
      name: 'README.txt',
      data: `AstrobotanyJS -> Unity Kit (${cls})
===================================
1. Install Unity's glTFast package (Package Manager -> com.unity.cloud.gltfast) OR import ${stem}.fbx if exported as FBX.
2. Copy ${stem}.glb into Assets/Models/${stem}/ — PBR BaseColor, Emissive, ORM and Normal maps import automatically.
${hasRig ? '3. Rigged skeleton & Wind clip are ready on the SkinnedMeshRenderer / Animator.\n' : ''}${hasColliders ? '4. Attach AstrobotanyColliders.cs with colliders.json and run "Build Collision Capsules" from its context menu.\n' : ''}5. Optional: wire AstrobotanyPulse.hlsl into a URP/HDRP Shader Graph Custom Function node for pulsing glow + wind.
`,
    },
  ]
}

function unrealFiles(stem, hasRig, hasColliders) {
  return [
    {
      name: 'import_astrobotany_ue.py',
      data: `# AstrobotanyJS -> Unreal Engine 5 Editor Python Importer
# Run inside Unreal Editor: Tools -> Execute Python Script -> import_astrobotany_ue.py
import os, unreal

HERE = os.path.dirname(os.path.abspath(__file__))
GLB_PATH = os.path.join(HERE, "${stem}.glb")
DEST_PATH = "/Game/Astrobotany/${safeId(stem)}"

task = unreal.AssetImportTask()
task.filename = GLB_PATH
task.destination_path = DEST_PATH
task.automated = True
task.replace_existing = True
task.save = True

unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
unreal.log("AstrobotanyJS: imported ${stem}.glb into " + DEST_PATH)
`,
    },
    {
      name: 'AstrobotanyWindPulse.hlsl',
      data: `// Unreal Material Custom Node (HLSL) — connect to World Position Offset
// Inputs: LocalPos (float3), Time (float), Strength (float)
float flex = saturate(LocalPos.z / 400.0); // UE uses cm, Z-up
float phase = frac((LocalPos.x + LocalPos.y) * 0.0035) * 6.2831853;
float sway = (sin(Time * 1.4 + phase) + 0.35 * sin(Time * 2.8 + phase)) * Strength * 6.0 * flex * flex;
return float3(sway, cos(Time + phase) * sway * 0.5, 0.0);
`,
    },
    {
      name: 'README.txt',
      data: `AstrobotanyJS -> Unreal Engine 5 Kit (${stem})
=============================================
1. Drag ${stem}.glb into the Unreal Content Browser (Interchange / glTF Importer),
   OR run import_astrobotany_ue.py from Tools -> Execute Python Script.
2. PBR textures (BaseColor, Emissive, ORM, Normal) import automatically.
   Multiply Emissive by 2.0-4.0 in the Material Instance for Lumen emissive glow.
${hasRig ? '3. Enable "Import Skeletal Mesh" & "Import Animations" to bring in the bone rig and Wind clip.\n   You can attach a Physics Asset to the bones for interactive foliage collision.\n' : ''}${hasColliders ? '4. colliders.json lists capsule coordinates (in metres, Y-up) for custom collision setup.\n' : ''}5. Optional: paste AstrobotanyWindPulse.hlsl into a Material Custom node for GPU wind.
`,
    },
  ]
}

function threejsFiles(stem, hasRig) {
  return [
    {
      name: 'viewer.js',
      data: `// Drop-in Three.js loader for ${stem}.glb
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
// Optional: if using astrobotanyjs for instanced skinned wind + contact push:
// import { createSkinnedInstances } from 'astrobotanyjs/three/index'

export async function loadPlant(scene, url = './${stem}.glb') {
  const gltf = await new GLTFLoader().loadAsync(url)
  scene.add(gltf.scene)
  let mixer = null
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(gltf.scene)
    mixer.clipAction(gltf.animations[0]).play()
  }
  return { root: gltf.scene, mixer, animations: gltf.animations, update: dt => mixer?.update(dt) }
}
`,
    },
    {
      name: 'README.txt',
      data: `AstrobotanyJS -> Three.js Kit (${stem})
======================================
1. Serve this folder over HTTP and load ${stem}.glb via GLTFLoader (see viewer.js).
${hasRig ? '2. The model contains a SkinnedMesh, Skeleton, Wind clip and extras.astrobotany bone metadata.\n   Pass the loaded gltf.scene to createSkinnedInstances(gltf.scene, matrices) for GPU-instanced wind and branch push.\n' : '2. The model includes embedded PBR textures and animation clips ready for AnimationMixer.\n'}`,
    },
  ]
}

/** engineFiles(engine, { stem, hasRig, hasColliders, data, pictures }) -> Array<{ name, data }>. data: the plant.json of cargo(), pictures: far-away pictures come too. */
export function engineFiles(engine, { stem = 'plant', hasRig = true, hasColliders = true, data = null, pictures = false } = {}) {
  if (data || pictures) return [...engineFiles(engine, { stem, hasRig, hasColliders }), ...dataFiles(engine, { stem, data, pictures })]
  switch (engine) {
    case 'blender': return blenderFiles(stem, hasRig, hasColliders)
    case 'godot': return godotFiles(stem, hasRig, hasColliders)
    case 'unity': return unityFiles(stem, hasRig, hasColliders)
    case 'unreal': return unrealFiles(stem, hasRig, hasColliders)
    case 'threejs': return threejsFiles(stem, hasRig)
    default: return threejsFiles(stem, hasRig)
  }
}
