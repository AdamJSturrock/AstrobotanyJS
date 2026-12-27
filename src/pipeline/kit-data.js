// The scripts of an engine kit that act on plant.json: particles where the plant lets things go, a label on every part you can pick, and
// how to draw the far-away pictures. They are written from each engine's documentation and have not been run inside the engines.

const SAY = '## Written from the documentation; not yet run inside Godot.'

const unity = `// Attach to the imported plant and assign plant.json. Fills in particle systems and marks what can be picked.
// Written from Unity's documentation; not yet run inside Unity.
using System;
using UnityEngine;

public class AstrobotanyPick : MonoBehaviour { public string partName; public string kind; public int pieces; public float luck; public float regrowSeconds; }

public class AstrobotanyPlant : MonoBehaviour {
    [Serializable] class Layer { public string shape; public int count; public float rate, life, size, sizeEnd, speed, spread, fall, drag, swirl, wind, alpha, glow, rest, burst; public float[] tint; }
    [Serializable] class Release { public int id; public string kind, name, when, does; public float amount, stock, refill; public float[] season; public Layer[] particles; }
    [Serializable] class Emitter { public string name; public int release; public float[] at, dir, colour; public float radius; }
    [Serializable] class Effects { public float wind; public Release[] releases; public Emitter[] emitters; }
    [Serializable] class Part { public string node, kind, name; public int yield; public float luck, regrow; }
    [Serializable] class Plant { public string name; public float height; public Effects effects; public Part[] harvest; }

    public TextAsset plantJson;
    [Range(0f, 2f)] public float amount = 1f;

    void Start() { Build(); }

    [ContextMenu("Build effects and parts")]
    public void Build() {
        if (plantJson == null) return;
        var plant = JsonUtility.FromJson<Plant>(plantJson.text);
        if (plant.harvest != null) foreach (var p in plant.harvest) {
            var t = Find(transform, p.node); if (t == null) continue;
            var pick = t.gameObject.GetComponent<AstrobotanyPick>(); if (pick == null) pick = t.gameObject.AddComponent<AstrobotanyPick>();
            pick.partName = p.name; pick.kind = p.kind; pick.pieces = p.yield; pick.luck = p.luck; pick.regrowSeconds = p.regrow;
        }
        if (plant.effects == null || plant.effects.emitters == null) return;
        foreach (var e in plant.effects.emitters) {
            var spot = Find(transform, e.name);
            if (spot == null) { // the importer left the empty nodes out: make one. glTF +X is Unity -X.
                spot = new GameObject(e.name).transform; spot.SetParent(transform, false);
                spot.localPosition = new Vector3(-e.at[0], e.at[1], e.at[2]); spot.localRotation = Quaternion.LookRotation(new Vector3(-e.dir[0], e.dir[1], e.dir[2]));
            }
            var r = plant.effects.releases[e.release]; int among = 0; foreach (var o in plant.effects.emitters) if (o.release == e.release) among++;
            for (int i = 0; i < r.particles.Length; i++) Particles(spot, r, r.particles[i], e, among, i);
        }
    }

    void Particles(Transform spot, Release r, Layer l, Emitter e, int among, int i) {
        string id = r.kind + "_" + i; var old = spot.Find(id); if (old != null) return;
        var go = new GameObject(id); go.transform.SetParent(spot, false); var ps = go.AddComponent<ParticleSystem>(); ps.Stop();
        var main = ps.main; main.simulationSpace = ParticleSystemSimulationSpace.World; main.startLifetime = l.life; main.startSpeed = l.speed; main.startSize = l.size * 2f; main.maxParticles = Mathf.Max(8, l.count * 2 / among + 1); main.gravityModifier = 0f;
        float k = l.tint[3]; main.startColor = new Color(Mathf.LinearToGammaSpace(Mathf.Lerp(e.colour[0], l.tint[0], k)), Mathf.LinearToGammaSpace(Mathf.Lerp(e.colour[1], l.tint[1], k)), Mathf.LinearToGammaSpace(Mathf.Lerp(e.colour[2], l.tint[2], k)), l.alpha);
        var emission = ps.emission; emission.rateOverTime = l.rate * amount / among;
        var shape = ps.shape; shape.shapeType = ParticleSystemShapeType.Cone; shape.angle = Mathf.Min(l.spread, 89f); shape.radius = Mathf.Max(0.001f, e.radius);
        var velocity = ps.velocityOverLifetime; velocity.enabled = true; velocity.space = ParticleSystemSimulationSpace.World; velocity.x = 0f; velocity.y = -l.fall; velocity.z = 0f;
        var drag = ps.limitVelocityOverLifetime; drag.enabled = l.drag > 0f; drag.limit = 1000f; drag.drag = l.drag;
        var size = ps.sizeOverLifetime; size.enabled = true; size.size = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.Linear(0f, l.size / Mathf.Max(l.size, l.sizeEnd), 1f, l.sizeEnd / Mathf.Max(l.size, l.sizeEnd)));
        if (l.sizeEnd > l.size) main.startSize = l.sizeEnd * 2f;
        var noise = ps.noise; noise.enabled = l.swirl > 0f; noise.strength = l.swirl; noise.frequency = 0.4f;
        var fade = ps.colorOverLifetime; fade.enabled = true; var g = new Gradient(); g.SetKeys(new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) }, new[] { new GradientAlphaKey(0f, 0f), new GradientAlphaKey(1f, 0.12f), new GradientAlphaKey(1f, 0.7f), new GradientAlphaKey(0f, 1f) }); fade.color = g;
        var shader = Shader.Find("Universal Render Pipeline/Particles/Unlit"); if (shader == null) shader = Shader.Find("Particles/Standard Unlit");
        if (shader != null) { var m = new Material(shader); m.SetFloat("_Surface", 1f); m.SetFloat("_Blend", l.glow > 0.5f ? 2f : 0f); m.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha); m.SetInt("_DstBlend", (int)(l.glow > 0.5f ? UnityEngine.Rendering.BlendMode.One : UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha)); m.SetInt("_ZWrite", 0); m.renderQueue = 3000; go.GetComponent<ParticleSystemRenderer>().material = m; }
        ps.Play();
    }

    static Transform Find(Transform t, string name) { if (t.name == name) return t; foreach (Transform c in t) { var f = Find(c, name); if (f != null) return f; } return null; }
}
`

const godot = `extends Node3D
## Attach to the imported plant scene, beside plant.json. Makes the particles and marks what can be picked.
${SAY}
@export_file("*.json") var plant_json: String = ""
@export_range(0.0, 2.0) var amount: float = 1.0

func _ready() -> void:
\tvar path := plant_json if plant_json != "" else get_scene_file_path().get_base_dir().path_join("plant.json")
\tif not FileAccess.file_exists(path):
\t\treturn
\tvar plant = JSON.parse_string(FileAccess.get_file_as_string(path))
\tif typeof(plant) != TYPE_DICTIONARY:
\t\treturn
\tfor part in plant.get("harvest", []):
\t\tvar node := find_child(part["node"], true, false)
\t\tif node:
\t\t\tnode.add_to_group("astrobotany_pick")
\t\t\tfor key in ["name", "kind", "yield", "luck", "regrow"]:
\t\t\t\tnode.set_meta("pick_" + key, part[key])
\tvar effects = plant.get("effects", null)
\tif effects == null:
\t\treturn
\tvar among := {}
\tfor e in effects["emitters"]:
\t\tamong[e["release"]] = among.get(e["release"], 0) + 1
\tfor e in effects["emitters"]:
\t\tvar spot := find_child(e["name"], true, false) as Node3D
\t\tif spot == null:
\t\t\tspot = Node3D.new()
\t\t\tspot.name = e["name"]
\t\t\tadd_child(spot)
\t\t\tspot.position = Vector3(e["at"][0], e["at"][1], e["at"][2])
\t\t\tspot.quaternion = Quaternion(Vector3.BACK, Vector3(e["dir"][0], e["dir"][1], e["dir"][2]).normalized())
\t\tfor layer in effects["releases"][int(e["release"])]["particles"]:
\t\t\tspot.add_child(_particles(layer, e, among[e["release"]]))

func _particles(l: Dictionary, e: Dictionary, among: int) -> GPUParticles3D:
\tvar p := GPUParticles3D.new()
\tp.amount = maxi(1, roundi(float(l["count"]) * amount / among))
\tp.lifetime = float(l["life"])
\tp.preprocess = p.lifetime
\tp.local_coords = false
\tvar m := ParticleProcessMaterial.new()
\tm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
\tm.emission_sphere_radius = maxf(0.001, float(e["radius"]))
\tm.direction = Vector3(0, 0, 1) # the node looks where things leave
\tm.spread = minf(180.0, float(l["spread"]))
\tm.initial_velocity_min = float(l["speed"]) * 0.7
\tm.initial_velocity_max = float(l["speed"]) * 1.2
\t# It settles at a steady speed; this pull takes it as far in its life.
\tm.gravity = Vector3(0, -2.0 * float(l["fall"]) / maxf(0.1, float(l["life"])), 0)
\tm.damping_min = float(l["drag"]) * float(l["speed"])
\tm.damping_max = m.damping_min
\tm.turbulence_enabled = float(l["swirl"]) > 0.0
\tm.turbulence_noise_strength = float(l["swirl"])
\tm.turbulence_influence_min = 0.02
\tm.turbulence_influence_max = 0.08
\tvar grow := Curve.new()
\tvar big := maxf(float(l["size"]), float(l["sizeEnd"]))
\tgrow.add_point(Vector2(0, float(l["size"]) / big))
\tgrow.add_point(Vector2(1, float(l["sizeEnd"]) / big))
\tvar curve := CurveTexture.new()
\tcurve.curve = grow
\tm.scale_curve = curve
\tvar k: float = l["tint"][3]
\tm.color = Color(lerpf(e["colour"][0], l["tint"][0], k), lerpf(e["colour"][1], l["tint"][1], k), lerpf(e["colour"][2], l["tint"][2], k)).linear_to_srgb()
\tm.color.a = float(l["alpha"])
\tp.process_material = m
\tvar quad := QuadMesh.new()
\tquad.size = Vector2(big, big) * 2.0
\tvar look := StandardMaterial3D.new()
\tlook.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
\tlook.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
\tlook.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
\tlook.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if float(l["glow"]) > 0.5 else BaseMaterial3D.BLEND_MODE_MIX
\tlook.vertex_color_use_as_albedo = true
\tquad.material = look
\tp.draw_pass_1 = quad
\treturn p
`

const far = stem => `shader_type spatial;
render_mode cull_disabled, depth_draw_opaque;
// The far-away pictures: put this on a QuadMesh of the width and height in ${stem}_far.json, standing at its centre.
// Written from Godot's documentation; not yet run inside Godot.
uniform sampler2D colour_tex : source_color, filter_linear_mipmap;
uniform sampler2D glow_tex : source_color, hint_default_black, filter_linear_mipmap;
uniform sampler2D normal_tex : filter_linear_mipmap;
uniform vec2 grid = vec2(4.0, 2.0);
uniform float glow_strength : hint_range(0.0, 5.0) = 1.8;
varying flat vec2 cell;
varying flat mat3 plant_to_view;

void vertex() {
    vec3 eye = (inverse(MODEL_MATRIX) * vec4(CAMERA_POSITION_WORLD, 1.0)).xyz;
    vec3 to = normalize(vec3(eye.x, 0.0, eye.z));
    float n = grid.x * grid.y;
    float view = mod(round(atan(to.x, to.z) / TAU * n) + n, n);
    cell = vec2(mod(view, grid.x), floor(view / grid.x));
    VERTEX = vec3(to.z, 0.0, -to.x) * VERTEX.x + vec3(0.0, VERTEX.y, 0.0);
    plant_to_view = mat3(VIEW_MATRIX) * mat3(MODEL_MATRIX);
}

void fragment() {
    vec2 uv = (cell + UV) / grid;
    vec4 c = texture(colour_tex, uv);
    ALBEDO = c.rgb;
    ALPHA = c.a;
    ALPHA_SCISSOR_THRESHOLD = 0.5;
    NORMAL = normalize(plant_to_view * (texture(normal_tex, uv).xyz * 2.0 - 1.0));
    EMISSION = texture(glow_tex, uv).rgb * glow_strength;
}
`
const farHlsl = stem => `// Which of the eight far-away pictures to show, for a custom node (Unity Shader Graph or an Unreal material).
// ToEye: from the plant to the camera, in the plant's own space with +Y up and glTF's axes (Unity: negate x; Unreal: swap y and z).
// UV: 0..1 over the card. The card is the width and height in ${stem}_far.json, stands at its centre and turns about the vertical to the camera.
// Not yet run inside an engine.
void AstrobotanyFar_float(float3 ToEye, float2 UV, out float2 PictureUV) {
    float n = 8.0;
    float view = fmod(round(atan2(ToEye.x, ToEye.z) / 6.2831853 * n) + n, n);
    float2 cell = float2(fmod(view, 4.0), floor(view / 4.0)); // four across, two down, from the top left
    PictureUV = (cell + UV) / float2(4.0, 2.0);
}
`

/** One row for every layer of particles at every point, for a data table: centimetres, as Unreal counts. */
function table(data) {
  const e = data.effects, rows = ['---,Emitter,Kind,Shape,SpawnRate,Lifetime,SpriteSizeStart,SpriteSizeEnd,Speed,ConeAngle,SettleSpeed,Drag,Noise,Alpha,Emissive,R,G,B,X,Y,Z'], among = e.emitters.reduce((o, x) => ({ ...o, [x.release]: (o[x.release] ?? 0) + 1 }), {}), n = x => +x.toFixed(4)
  for (const x of e.emitters) e.releases[x.release].particles.forEach((l, i) => rows.push([`${x.name}_${i}`, x.name, x.kind, l.shape, n(l.rate / among[x.release]), l.life, n(l.size * 200), n(l.sizeEnd * 200), n(l.speed * 100), l.spread, n(l.fall * 100), l.drag, n(l.swirl * 100), l.alpha, l.glow, ...[0, 1, 2].map(k => n(x.colour[k] + (l.tint[k] - x.colour[k]) * l.tint[3])), n(x.at[0] * 100), n(x.at[2] * 100), n(x.at[1] * 100)].join(',')))
  return rows.join('\n') + '\n'
}

const threeFile = stem => `// The living plant instead of the file: the same genome with its effects and its parts, in AstrobotanyJS.
import { createPlant } from 'astrobotanyjs/three/index'
export async function livingPlant(scene) {
  const [genome, data] = await Promise.all(['./genome.json', './plant.json'].map(u => fetch(u).then(r => r.json())))
  const plant = createPlant(genome, { detail: 0.5, features: Object.fromEntries(data.features.filter(f => ['effects', 'behaviours', 'harvest'].includes(f)).map(f => [f, true])) })
  scene.add(plant); return plant // plant.userData.effects, .traits and .harvest hold what the switches added; ${stem}.glb is the still copy
}
`

const guide = { blender: 'Empties named fx_... stand where things leave the plant and look along +Z; their custom properties say what. Blender has no use for the rest by itself.', godot: 'Attach astrobotany_plant_data.gd to the plant\'s scene: it reads plant.json, makes the particles and puts pickable parts in the group "astrobotany_pick".', unity: 'Add AstrobotanyPlant.cs to the project, attach it to the plant and drop plant.json on it.', unreal: 'Particles: import astrobotany_effects.csv as a Data Table (make a struct with the same columns) and feed a Niagara system from it: SpawnRate, Lifetime and so on are named after Niagara\'s own inputs, in centimetres. Bones or sockets named fx_... come with the GLB where the importer keeps empty nodes.', threejs: 'living.js grows the plant itself from genome.json, with its effects.' }

/** dataFiles(engine, { stem, data, pictures }) -> [{ name, data }]: what an engine kit adds when there is a plant.json or there are far-away pictures. */
export function dataFiles(engine, { stem = 'plant', data = null, pictures = false } = {}) {
  const out = []
  if (data) {
    if (engine === 'unity') out.push({ name: 'AstrobotanyPlant.cs', data: unity })
    if (engine === 'godot') out.push({ name: 'astrobotany_plant_data.gd', data: godot })
    if (engine === 'unreal' && data.effects) out.push({ name: 'astrobotany_effects.csv', data: table(data) })
    if (engine === 'threejs') out.push({ name: 'living.js', data: threeFile(stem) })
  }
  if (pictures && engine === 'godot') out.push({ name: 'astrobotany_far.gdshader', data: far(stem) })
  if (pictures && (engine === 'unity' || engine === 'unreal')) out.push({ name: 'AstrobotanyFar.hlsl', data: farHlsl(stem) })
  out.push({ name: 'EXTRAS.txt', data: [`What came with ${stem}, and how to use it`, '', ...(data ? ['plant.json holds what a model file cannot: ' + data.features.join(', ') + '.', 'Every field is described in docs/EXPORTS.md of AstrobotanyJS.', guide[engine] ?? guide.threejs] : []), ...(data?.harvest ? ['', 'Objects named pick_... can be taken off: each stands at the point where it is attached. plant.json names them.'] : []), ...(pictures ? ['', `${stem}_far_*.png show the plant from eight sides, ${stem}_far.json says which is which: two triangles instead of the plant, far away.`] : []), '', 'These scripts were written from the documentation of the engine and have not been run inside it yet.', ''].join('\n') })
  return out
}
