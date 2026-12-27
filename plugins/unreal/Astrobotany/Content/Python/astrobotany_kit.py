"""The parts of the importer that need no Unreal: reading a kit, and writing the wind for a material. test/engine-kit.test.mjs runs them."""
import json
import os
import re
import zipfile

VERSION = 1  # the newest kit.json this plugin reads
HERE = os.path.dirname(os.path.abspath(__file__))


class KitError(Exception):
    """Something about a kit that the person can fix, in plain words."""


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


def unpack(path, folder):
    """Checks a kit and unpacks it to folder/<stem>. Returns (kit, capsules, that folder)."""
    try:
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
            if "kit.json" not in names:
                raise KitError("There is no kit.json in it. Export an engine kit from AstrobotanyJS again: older kits have none.")
            kit = json.loads(z.read("kit.json"))
            if not isinstance(kit, dict) or kit.get("format") != "astrobotany-kit":
                raise KitError("kit.json is not from AstrobotanyJS.")
            if not isinstance(kit.get("version"), int) or not 1 <= kit["version"] <= VERSION:
                raise KitError(f"This kit is version {kit.get('version')} and this plugin reads up to {VERSION}. Update the plugin.")
            if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", str(kit.get("stem", ""))) or not kit.get("lods"):
                raise KitError("kit.json is damaged: export the kit again.")
            home = os.path.join(folder, kit["stem"])
            os.makedirs(home, exist_ok=True)
            for lod in kit["lods"]:
                # Only plain names that are there: a zip must not write outside its own folder.
                if "/" in lod["file"] or "\\" in lod["file"] or lod["file"] not in names:
                    raise KitError(f"{lod['file']} is missing from the kit.")
                z.extract(lod["file"], home)
                if kit.get("moves") == "shapes":
                    without_shapes(os.path.join(home, lod["file"]))
            shapes = json.loads(z.read(kit["colliders"])) if kit.get("colliders") in names else []
            return kit, shapes, home
    except (zipfile.BadZipFile, OSError, ValueError) as e:
        raise KitError(f"{os.path.basename(path)} is not a kit I can open.") from e


def asset_name(text):
    """A name Unreal takes: letters, digits and _."""
    return re.sub(r"[^A-Za-z0-9]+", "_", text).strip("_") or "Plant"


def capsules(shapes):
    """[{ center, axis, radius, length }] in Unreal's centimetres, Z up. length is without the round ends."""
    turn = lambda p, by: (p[0] * by, p[2] * by, p[1] * by)  # glTF's y is up; Unreal's z is
    return [{"center": turn(c["center"], 100), "axis": turn(c["axis"], 1), "radius": c["radius"] * 100, "length": max(0.0, c["height"] - 2 * c["radius"]) * 100} for c in shapes]


# What the material asks for, and which of kit.json's numbers go in.
WIND = ("height", "swing", "water", "restless", "wave", "signalSpeed", "strength", "speed")
LIGHT = ("train", "sharp", "throb", "tempo", "signalSpeed")


def parameters(kit):
    """Every material parameter that comes from the kit."""
    w, g = kit["wind"], kit["glow"]
    return {"height": kit["height"], "swing": w["swing"], "water": w["water"], "restless": w["restless"], "wave": w["wave"], "signalSpeed": w["signal"],
            "strength": 0.0 if kit["moves"] == "bones" else 1.0, "run": g["run"], "dots": g["dots"], "ring": g["ring"], "spark": g["spark"],
            "train": g["train"], "sharp": g["sharp"], "throb": g["throb"], "tempo": g["tempo"]}


def _functions(name, fields):
    """The shared formulas as one local struct: a material's Custom node may hold no functions of its own, but a struct in it may."""
    with open(os.path.join(HERE, "astrobotany_sway.hlsl"), encoding="utf-8") as f:
        text = f.read()
    text = re.sub(r"//[^\n]*", "", text)
    text = re.sub(r"^#.*$", "", text, flags=re.M)
    text = re.sub(r"^struct [^\n]*$", "", text, flags=re.M)
    text = text.replace("ASTRO_TAU", "6.2831853").replace("AstroPlant q, ", "").replace("AstroLight q, ", "")
    text = re.sub(r"\bq\.", "", text)
    members = "".join(f"float {f}; " for f in fields if f != "shares") + "float4 shares;"
    return f"struct {name} {{\n" + members + "\n" + "\n".join(l for l in text.split("\n") if l.strip()) + f"\n}};\n{name} a;\n"


FIELDS = tuple(dict.fromkeys(WIND + LIGHT))


def _set(names):
    return "".join(f"a.{f} = {f if f in names else '0'}; " for f in FIELDS)


def wind_code():
    """World Position Offset, in centimetres. Inputs: wind_inputs()."""
    return (_functions("AstroWind", FIELDS) + _set(WIND) + "a.shares = float4(0, 0, 0, 0);\n"
            "float2 blows = float2(cos(Direction), sin(Direction));\n"
            "float travel = dot(World.xy, blows) * 0.0035;\n"
            "float3 o = a.AstroSway(travel, blows, 1.0, Uv1.x, Uv1.y, Uv2.x, Uv2.y, Uv3.x, Seconds);\n"
            "return float3(o.x, o.z, o.y) * 100.0;")


def light_code():
    """How bright the plant's light is. Inputs: light_inputs()."""
    return _functions("AstroLight", FIELDS) + _set(LIGHT) + "a.shares = float4(run, dots, ring, spark);\nreturn lerp(1.0, a.AstroSignal(Uv1.x, Uv3.x, Uv2.y, Seconds + dot(Stands, float3(0.017, 0.023, 0.0))), pulse);"


def wind_inputs():
    return ("World", "Uv1", "Uv2", "Uv3", "Seconds", "Direction") + WIND


def light_inputs():
    return ("Stands", "Uv1", "Uv2", "Uv3", "Seconds", "pulse", "run", "dots", "ring", "spark") + LIGHT
