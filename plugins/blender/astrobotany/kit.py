"""Reads a kit (docs/ENGINES.md in AstrobotanyJS): meshes in a collection for each level, materials, wind, collision capsules."""
import json
import math
import os
import re
import tempfile
import zipfile

import bpy
from mathutils import Vector

from . import wind as motion
from .graph import set_input

VERSION = 1  # the newest kit.json this add-on reads


class KitError(Exception):
    """Something about the kit that the person can fix, in plain words."""


def read_kit(path):
    """kit.json of a zip, checked, and the zip's file names."""
    try:
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
            if "kit.json" not in names:
                raise KitError("There is no kit.json in it. Export an engine kit from AstrobotanyJS again: older kits have none")
            kit = json.loads(z.read("kit.json"))
    except (zipfile.BadZipFile, OSError, ValueError) as e:
        raise KitError(f"{os.path.basename(path)} is not a kit I can open") from e
    if not isinstance(kit, dict) or kit.get("format") != "astrobotany-kit":
        raise KitError("kit.json is not from AstrobotanyJS")
    if not isinstance(kit.get("version"), int) or not 1 <= kit["version"] <= VERSION:
        raise KitError(f"This kit is version {kit.get('version')} and this add-on reads up to {VERSION}. Update the add-on")
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", str(kit.get("stem", ""))) or not kit.get("lods"):
        raise KitError("kit.json is damaged: export the kit again")
    for name in [l["file"] for l in kit["lods"]] + [kit.get("colliders")]:
        # Only plain names that are there: a zip must not reach outside its own folder.
        if name and ("/" in name or "\\" in name or name not in names):
            raise KitError(f"{name} is missing from the kit")
    return kit


def without_shapes(file):
    """Takes the shape keys and clips out of a GLB. A kit exported without bones brings its loop as shape keys: heavy, and the wind does that here."""
    with open(file, "rb") as f:
        b = f.read()
    n = int.from_bytes(b[12:16], "little")
    page = json.loads(b[20:20 + n])
    page.pop("animations", None)
    for mesh in page.get("meshes", []):
        mesh.pop("weights", None)
        for part in mesh["primitives"]:
            part.pop("targets", None)
    text = json.dumps(page, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    rest = b[20 + n:]
    with open(file, "wb") as f:
        f.write(b[:8] + (20 + len(text) + len(rest)).to_bytes(4, "little") + len(text).to_bytes(4, "little") + b[16:20] + text + rest)


def import_zip(context, path, wind=True, levels=True, colliders=True):
    """Brings a kit into the scene. Returns its collection."""
    kit = read_kit(path)
    top = bpy.data.collections.new(kit["name"])
    top["astrobotany"] = f"{kit['family']} {kit['seed']}"
    context.scene.collection.children.link(top)
    with tempfile.TemporaryDirectory() as folder, zipfile.ZipFile(path) as z:
        for i, lod in enumerate(kit["lods"][: None if levels else 1]):
            file = z.extract(lod["file"], folder)
            if wind and kit["moves"] == "shapes":
                without_shapes(file)
            level = bpy.data.collections.new(f"{kit['name']} LOD{i}")
            level["astrobotany_level"], level["triangles"], level["until"] = i, lod["triangles"], lod["until"]
            top.children.link(level)
            for o in _load(file):
                for c in list(o.users_collection):
                    c.objects.unlink(o)
                level.objects.link(o)
                if o.type == "MESH":
                    o.name = o.data.name = f"{kit['name']} LOD{i}"
                    _numbers(o.data)
                    for m in o.data.materials:
                        _dress(m, kit)
                    if wind and kit["moves"] != "bones":
                        _blow(o, kit)
            level.hide_viewport = level.hide_render = i > 0  # one level at a time; the others wait in the outliner
        if colliders and kit.get("colliders"):
            _capsules(json.loads(z.read(kit["colliders"])), kit, top)
    return top


def _load(file):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=file)
    return [o for o in bpy.data.objects if o not in before]


def _numbers(mesh):
    """Moves the sway numbers out of the spare UV maps, where every engine can read them, into attributes with names."""
    maps = list(mesh.uv_layers)[1:]
    if len(maps) < 3:
        return
    corners, count = len(mesh.loops), len(mesh.vertices)
    at, uv = [0] * corners, [0.0] * corners * 2
    mesh.loops.foreach_get("vertex_index", at)
    kept = {}
    for layer, (first, second) in zip(maps, (("flex", "beat"), ("swing", "phase"), ("along", None))):
        layer.uv.foreach_get("vector", uv)
        one, two = [0.0] * count, [0.0] * count
        for c, v in enumerate(at):
            one[v], two[v] = uv[c * 2], 1.0 - uv[c * 2 + 1]  # Blender turns v over
        kept[first] = one
        if second:
            kept[second] = two
    for name in [layer.name for layer in maps]:
        mesh.uv_layers.remove(mesh.uv_layers[name])
    for name in [a.name for a in mesh.attributes if a.name.upper() == "_SWAY"]:
        mesh.attributes.remove(mesh.attributes[name])
    for name, values in kept.items():
        mesh.attributes.new(f"astro_{name}", "FLOAT", "POINT").data.foreach_set("value", values)


def _dress(m, kit):
    """Glow that travels, light through leaves, and real glass."""
    if not m or m.get("astrobotany"):
        return
    m["astrobotany"] = True
    if m.node_tree is None:
        return
    nodes, links = m.node_tree.nodes, m.node_tree.links
    skin = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not skin:
        return
    kind = m.name.split(".")[0]
    light = nodes.new("ShaderNodeGroup")
    light.node_tree = motion.light_group()
    light.location = (skin.location.x - 420, skin.location.y - 420)
    for k, x in kit["glow"].items():
        light.inputs[k.capitalize()].default_value = x
    power = nodes.new("ShaderNodeMath")
    power.operation, power.label, power.inputs[1].default_value = "MULTIPLY", "Glow", 4.0
    power.location = (skin.location.x - 210, skin.location.y - 420)
    links.new(light.outputs[0], power.inputs[0])
    links.new(power.outputs[0], skin.inputs["Emission Strength"])
    if kind in kit["materials"]["glass"]:
        for name, x in (("Transmission Weight", 0.9), ("Roughness", 0.08), ("IOR", 1.2), ("Alpha", 1.0)):
            for link in list(skin.inputs[name].links):
                links.remove(link)
            skin.inputs[name].default_value = x
        m.surface_render_method = "DITHERED"
        m.use_raytrace_refraction = True
    elif kind in kit["materials"]["thin"] or kind == "cards":
        skin.inputs["Subsurface Weight"].default_value = 0.15
        skin.inputs["Subsurface Scale"].default_value = 0.01 * kit["height"]


def _blow(o, kit):
    m = o.modifiers.new("Wind", "NODES")
    m.node_group = motion.wind_group()
    for name, x in (("Water", kit["wind"]["water"]), ("Height", kit["height"]), ("Swing", kit["wind"]["swing"]), ("Restless", kit["wind"]["restless"]), ("Wave", kit["wind"]["wave"]), ("Signal", kit["wind"]["signal"])):
        set_input(m, name, float(x))


def _capsules(shapes, kit, top):
    home = bpy.data.collections.new(f"{kit['name']} Colliders")
    home.hide_render = True
    top.children.link(home)
    for c in shapes:
        a, b = (Vector((p[0], -p[2], p[1])) for p in (c["start"], c["end"]))
        o = bpy.data.objects.new(c["name"], _capsule(c["name"], c["radius"], (b - a).length))
        o.location, o.display_type, o.rotation_mode = (a + b) / 2, "WIRE", "QUATERNION"
        if (b - a).length > 1e-6:
            o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
        home.objects.link(o)


def _capsule(name, r, length, around=12, caps=3):
    """A capsule along z: length is between the middles of its two round ends."""
    rings = [(math.sin(k / caps * math.pi / 2) * r, -math.cos(k / caps * math.pi / 2) * r - length / 2) for k in range(caps + 1)]
    rings += [(x, -z) for x, z in reversed(rings)]
    points = [(0, 0, rings[0][1])] + [(x * math.cos(i / around * math.tau), x * math.sin(i / around * math.tau), z) for x, z in rings[1:-1] for i in range(around)] + [(0, 0, rings[-1][1])]
    faces, last = [(0, 1 + (i + 1) % around, 1 + i) for i in range(around)], len(points) - 1
    for k in range(len(rings) - 3):
        for i in range(around):
            j = (i + 1) % around
            faces.append((1 + k * around + i, 1 + k * around + j, 1 + (k + 1) * around + j, 1 + (k + 1) * around + i))
    faces += [(last, last - around + i, last - around + (i + 1) % around) for i in range(around)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    return mesh
