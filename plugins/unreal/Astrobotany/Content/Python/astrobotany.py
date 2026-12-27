"""Astrobotany for Unreal: kits from AstrobotanyJS become static meshes with levels, collision, wind and glow, and foliage types.

In the editor's Python console:
    import astrobotany
    astrobotany.import_kit(r"C:/Downloads/skybell.zip")
    astrobotany.grow("skybell", 7, r"C:/AstrobotanyJS")     # needs Node.js and AstrobotanyJS on this computer
Not yet run in Unreal: see the README.
"""
import os
import subprocess
import tempfile

import unreal

import astrobotany_kit as kits

HOME = "/Game/Astrobotany"
MATERIALS = HOME + "/Materials"
DEFAULTS = {"height": 1.0, "swing": 0.0, "water": 0.0, "restless": 0.0, "wave": 0.0, "signalSpeed": 0.3, "strength": 1.0, "speed": 1.0, "run": 0.0, "dots": 0.0, "ring": 0.0, "spark": 0.0,
            "train": 2.2, "sharp": 0.4, "throb": 0.0, "tempo": 0.3, "pulse": 1.0, "Direction": 0.4, "Glow": 3.0}
PICTURES = {"baseColor": "Colour", "normal": "Relief", "orm": "OcclusionRoughnessMetal", "emissive": "Light"}
_edit, _assets = unreal.MaterialEditingLibrary, unreal.EditorAssetLibrary


def import_new(again=False):
    """Imports the kits in <project>/AstrobotanyKits."""
    folder = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), "AstrobotanyKits")
    os.makedirs(folder, exist_ok=True)
    zips = sorted(f for f in os.listdir(folder) if f.lower().endswith(".zip"))
    if not zips:
        return _say(f"Put kits (.zip) in {folder}, then choose this again.")
    done, bad = [], []
    with unreal.ScopedSlowTask(len(zips), "Importing plants") as task:
        task.make_dialog(True)
        for name in zips:
            if task.should_cancel():
                break
            task.enter_progress_frame(1, name)
            try:
                made = import_kit(os.path.join(folder, name), again)
                if made:
                    done.append(made)
            except kits.KitError as e:
                bad.append(f"{name}: {e}")
    _say("\n".join(([f"Imported {len(done)}: " + ", ".join(done)] if done else ["Nothing new to import."]) + bad))


def import_kit(path, again=True):
    """Imports one kit. Returns the static mesh's path, or None when it is there already and again is False."""
    with tempfile.TemporaryDirectory() as folder:
        kit, shapes, files = kits.unpack(path, folder)
        name, home = kits.asset_name(kit["stem"]), f"{HOME}/{kits.asset_name(kit['stem'])}"
        target = f"{home}/SM_{name}"
        if _assets.does_asset_exist(target):
            if not again:
                return None
            _assets.delete_directory(home)
        if kit["moves"] != "shader":
            raise kits.KitError("This kit moves by bones or shape keys. For Unreal, export it without bones: the material does the wind.")
        if not kit.get("textures"):
            raise kits.KitError("This kit has no pictures. For Unreal, export it with painted textures.")
        levels = [_level(kit, lod, i, os.path.join(files, lod["file"]), f"{home}/LOD{i}", name) for i, lod in enumerate(kit["lods"])]
    if not _assets.rename_asset(levels[0].get_path_name(), target):
        raise kits.KitError(f"I could not name the mesh {target}.")
    mesh = unreal.load_asset(target)
    _join(mesh, levels, kit)
    _collide(mesh, kits.capsules(shapes))
    _assets.save_loaded_asset(mesh)
    _foliage(mesh, kit, name, home)
    _assets.save_directory(home)
    unreal.log(f"Astrobotany: made {target}")
    return target


def grow(family, seed=1, folder="", node="node"):
    """Grows a plant with AstrobotanyJS on this computer and imports it. folder: where AstrobotanyJS is."""
    tool = os.path.join(folder, "tools", "engine-kit.mjs")
    if not os.path.isfile(tool):
        raise kits.KitError("Give the folder of AstrobotanyJS: download it and run npm install in it once.")
    with tempfile.TemporaryDirectory() as out:
        zipped = os.path.join(out, "kit.zip")
        try:
            run = subprocess.run([node, tool, "--family", str(family), "--seed", str(int(seed)), "--out", zipped, "--quiet"], capture_output=True, text=True, timeout=600)
        except FileNotFoundError:
            raise kits.KitError("Node.js was not found. Install it from nodejs.org, or give its full path as node.") from None
        if run.returncode:
            raise kits.KitError(run.stderr.strip() or "AstrobotanyJS could not grow it.")
        return import_kit(zipped)


def _say(text):
    unreal.log(f"Astrobotany: {text}")
    unreal.EditorDialog.show_message("Astrobotany", text, unreal.AppMsgType.OK)


def _level(kit, lod, i, file, folder, name):
    """Imports one GLB (Unreal hands it to Interchange) and dresses its mesh."""
    task = unreal.AssetImportTask()
    for k, v in (("filename", file), ("destination_path", folder), ("automated", True), ("replace_existing", True), ("save", False)):
        task.set_editor_property(k, v)
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    found = [a for a in (unreal.load_asset(p) for p in _assets.list_assets(folder, recursive=True)) if a]
    mesh = next((a for a in found if isinstance(a, unreal.StaticMesh)), None)
    if not mesh:
        raise kits.KitError(f"{lod['file']} did not import. Is the Interchange plugin on?")
    pictures = {k: next((a for a in found if isinstance(a, unreal.Texture2D) and k.lower() in a.get_name().lower()), None) for k in PICTURES}
    if pictures["orm"]:
        pictures["orm"].set_editor_property("srgb", False)
        pictures["orm"].set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_MASKS)
    for slot, old in enumerate(mesh.get_editor_property("static_materials")):
        kind = str(old.get_editor_property("material_slot_name"))
        mesh.set_material(slot, _material(kit, lod, kind, pictures, f"MI_{name}_LOD{i}_{kits.asset_name(kind)}", folder))
    return mesh


def _join(mesh, levels, kit):
    """Puts the further levels into the first mesh, with the sizes at which they take over."""
    editor = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
    for i, level in enumerate(levels):
        # Lightmap coordinates would be written over the sway numbers.
        how = editor.get_lod_build_settings(level, 0)
        how.set_editor_property("generate_lightmap_u_vs", False)
        how.set_editor_property("use_full_precision_u_vs", True)
        editor.set_lod_build_settings(level, 0, how)
        if editor.get_num_uv_channels(level, 0) < 4:
            unreal.log_warning(f"Astrobotany: LOD{i} came in without its sway numbers (UV sets 1 to 3), so it will not move in the wind.")
        if i:
            editor.set_lod_from_static_mesh(mesh, i, level, 0, False)
    editor.set_lod_screen_sizes(mesh, [1.0] + [lod["screenHeight"] for lod in kit["lods"][:-1]])


def _collide(mesh, shapes):
    if not shapes:
        return
    editor = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
    editor.remove_collisions(mesh)
    made = []
    for c in shapes:
        s = unreal.KSphylElem()
        s.set_editor_property("center", unreal.Vector(*c["center"]))
        s.set_editor_property("rotation", unreal.MathLibrary.make_rot_from_z(unreal.Vector(*c["axis"])))
        s.set_editor_property("radius", c["radius"])
        s.set_editor_property("length", c["length"])
        made.append(s)
    body = mesh.get_editor_property("body_setup")
    if not body:
        return unreal.log_warning("Astrobotany: this mesh takes no collision shapes.")
    all_of_it = body.get_editor_property("agg_geom")
    all_of_it.set_editor_property("sphyl_elems", made)
    body.set_editor_property("agg_geom", all_of_it)


def _foliage(mesh, kit, name, home):
    """A foliage type, ready for Foliage mode and for PCG's static mesh spawner."""
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    kind = tools.create_asset(f"FT_{name}", home, unreal.FoliageType_InstancedStaticMesh, unreal.FoliageType_InstancedStaticMeshFactory())
    if not kind:
        return unreal.log_warning("Astrobotany: no foliage type was made.")
    kind.set_editor_property("mesh", mesh)
    for k, v in (("scale_x", unreal.FloatInterval(0.7, 1.3)), ("align_to_normal", False), ("random_yaw", True), ("ground_slope_angle", unreal.FloatInterval(0.0, 40.0)), ("radius", max(20.0, kit["reach"] * 60))):
        kind.set_editor_property(k, v)


def _material(kit, lod, kind, pictures, name, folder):
    """An instance of one of the four plant materials, with this plant's pictures and rhythm."""
    how = "Cards" if lod.get("cards") else "Glass" if kind in kit["materials"]["glass"] else "Thin" if kind in kit["materials"]["thin"] or kind.endswith("tissue") else "Solid"
    m = unreal.AssetToolsHelpers.get_asset_tools().create_asset(name, folder, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
    _edit.set_material_instance_parent(m, _master(how, pictures))
    for k, v in kits.parameters(kit).items():
        _edit.set_material_instance_scalar_parameter_value(m, k, v)
    for k, slot in PICTURES.items():
        if pictures[k]:
            _edit.set_material_instance_texture_parameter_value(m, slot, pictures[k])
    _edit.update_material_instance(m)
    return m


def _master(how, pictures):
    """One of the four plant materials, made the first time it is asked for."""
    path = f"{MATERIALS}/M_Astrobotany_{how}"
    if _assets.does_asset_exist(path):
        return unreal.load_asset(path)
    m = unreal.AssetToolsHelpers.get_asset_tools().create_asset(f"M_Astrobotany_{how}", MATERIALS, unreal.Material, unreal.MaterialFactoryNew())
    add = lambda kind, x, y: _edit.create_material_expression(m, kind, x, y)
    known = {}

    def number(k):
        if k not in known:
            known[k] = add(unreal.MaterialExpressionScalarParameter, -1500, 90 * len(known))
            known[k].set_editor_property("parameter_name", k)
            known[k].set_editor_property("default_value", DEFAULTS[k])
        return known[k]

    def given(k):
        """The inputs that are not dials."""
        if k in known or k in DEFAULTS:
            return number(k)
        kinds = {"World": unreal.MaterialExpressionWorldPosition, "Stands": unreal.MaterialExpressionObjectPositionWS, "Seconds": unreal.MaterialExpressionTime}
        known[k] = add(kinds.get(k, unreal.MaterialExpressionTextureCoordinate), -1500, 90 * len(known))
        if k.startswith("Uv"):
            known[k].set_editor_property("coordinate_index", int(k[2:]))
        if k == "World":  # where it stands before the wind has moved it
            known[k].set_editor_property("world_position_shader_offset", unreal.WorldPositionIncludedOffsets.WPT_EXCLUDE_ALL_SHADER_OFFSETS)
        return known[k]

    def formula(code, names, kind, about, y):
        node = add(unreal.MaterialExpressionCustom, -900, y)
        node.set_editor_property("description", about)
        node.set_editor_property("output_type", kind)
        inputs = []
        for n in names:
            one = unreal.CustomInput()
            one.set_editor_property("input_name", n)
            inputs.append(one)
        node.set_editor_property("inputs", inputs)
        node.set_editor_property("code", code)
        for n in names:
            _edit.connect_material_expressions(given(n), "", node, n)
        return node

    def example(k, other):
        """A picture of the right sort for a slot: a copy of this plant's own, so that the material never loses it."""
        copy = f"{MATERIALS}/T_Example_{k}"
        if not _assets.does_asset_exist(copy) and pictures[k]:
            _assets.duplicate_asset(pictures[k].get_path_name(), copy)
        return copy if _assets.does_asset_exist(copy) else other

    def picture(slot, y, kind, default):
        t = add(unreal.MaterialExpressionTextureSampleParameter2D, -900, y)
        t.set_editor_property("parameter_name", slot)
        t.set_editor_property("sampler_type", kind)
        t.set_editor_property("texture", unreal.load_asset(default))
        return t

    p = unreal.MaterialProperty
    blend = {"Solid": unreal.BlendMode.BLEND_OPAQUE, "Thin": unreal.BlendMode.BLEND_OPAQUE, "Glass": unreal.BlendMode.BLEND_TRANSLUCENT, "Cards": unreal.BlendMode.BLEND_MASKED}[how]
    m.set_editor_property("blend_mode", blend)
    m.set_editor_property("two_sided", how != "Solid")
    if how in ("Thin", "Cards"):
        m.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
    if how == "Glass":
        m.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
    if how == "Cards":
        m.set_editor_property("opacity_mask_clip_value", 0.4)

    sampler = unreal.MaterialSamplerType
    colour = picture("Colour", -900, sampler.SAMPLERTYPE_COLOR, example("baseColor", "/Engine/EngineResources/DefaultTexture"))
    relief = picture("Relief", -600, sampler.SAMPLERTYPE_NORMAL, "/Engine/EngineMaterials/DefaultNormal")
    orm = picture("OcclusionRoughnessMetal", -300, sampler.SAMPLERTYPE_MASKS, example("orm", "/Engine/EngineMaterials/DefaultDiffuse"))
    light = picture("Light", 0, sampler.SAMPLERTYPE_COLOR, "/Engine/EngineResources/Black")
    _edit.connect_material_property(colour, "RGB", p.MP_BASE_COLOR)
    _edit.connect_material_property(relief, "RGB", p.MP_NORMAL)
    for channel, to in (("R", p.MP_AMBIENT_OCCLUSION), ("G", p.MP_ROUGHNESS), ("B", p.MP_METALLIC)):
        _edit.connect_material_property(orm, channel, to)

    beats = formula(kits.light_code(), kits.light_inputs(), unreal.CustomMaterialOutputType.CMOT_FLOAT1, "How bright the plant's light is", 300)
    power, shine = add(unreal.MaterialExpressionMultiply, -500, 300), add(unreal.MaterialExpressionMultiply, -250, 100)
    _edit.connect_material_expressions(beats, "", power, "A")
    _edit.connect_material_expressions(number("Glow"), "", power, "B")
    _edit.connect_material_expressions(light, "RGB", shine, "A")
    _edit.connect_material_expressions(power, "", shine, "B")
    _edit.connect_material_property(shine, "", p.MP_EMISSIVE_COLOR)

    if how in ("Thin", "Cards"):
        through, much = add(unreal.MaterialExpressionMultiply, -250, -500), add(unreal.MaterialExpressionConstant, -500, -450)
        much.set_editor_property("r", 0.35)
        _edit.connect_material_expressions(colour, "RGB", through, "A")
        _edit.connect_material_expressions(much, "", through, "B")
        _edit.connect_material_property(through, "", p.MP_SUBSURFACE_COLOR)
    if how == "Cards":
        _edit.connect_material_property(colour, "A", p.MP_OPACITY_MASK)
    if how == "Glass":  # clearest face on
        rim = add(unreal.MaterialExpressionFresnel, -500, 600)
        rim.set_editor_property("exponent", 2.2)
        rim.set_editor_property("base_reflect_fraction", 0.25)
        _edit.connect_material_property(rim, "", p.MP_OPACITY)

    wind = formula(kits.wind_code(), kits.wind_inputs(), unreal.CustomMaterialOutputType.CMOT_FLOAT3, "The wind, as in AstrobotanyJS", 700)
    _edit.connect_material_property(wind, "", p.MP_WORLD_POSITION_OFFSET)
    m.set_editor_property("used_with_instanced_static_meshes", True)
    _edit.recompile_material(m)
    _assets.save_loaded_asset(m)
    return m
