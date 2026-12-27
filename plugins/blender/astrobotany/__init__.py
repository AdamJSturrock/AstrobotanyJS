"""Astrobotany for Blender: imports kits made by AstrobotanyJS, and can grow them when Node.js is installed."""
import os
import subprocess
import tempfile

import bpy
from bpy.props import BoolProperty, EnumProperty, FloatProperty, IntProperty, StringProperty
from bpy_extras.io_utils import ImportHelper

from . import kit, scatter

NO_NODE = "Node.js was not found. Install it from nodejs.org, or write its full path in this add-on's preferences"
NO_TOOL = "Set the AstrobotanyJS folder in this add-on's preferences first (download it and run 'npm install' in it once)"


def tool_command(folder, node, family, seed, out):
    """The command that grows a plant, or None when the folder is not AstrobotanyJS."""
    tool = os.path.join(bpy.path.abspath(folder or ""), "tools", "engine-kit.mjs")
    return [node or "node", tool, "--family", family, "--seed", str(seed), "--out", out, "--quiet"] if folder and os.path.isfile(tool) else None


class AstrobotanyPreferences(bpy.types.AddonPreferences):
    bl_idname = __package__

    folder: StringProperty(name="AstrobotanyJS folder", subtype="DIR_PATH", description="Only needed to grow plants from inside Blender")
    node: StringProperty(name="Node.js command", default="node")

    def draw(self, _context):
        self.layout.prop(self, "folder")
        self.layout.prop(self, "node")


class ASTROBOTANY_OT_import(bpy.types.Operator, ImportHelper):
    bl_idname = "astrobotany.import_kit"
    bl_label = "Import Astrobotany kit"
    bl_description = "Import an engine kit (.zip) exported from AstrobotanyJS"
    bl_options = {"REGISTER", "UNDO"}

    filename_ext = ".zip"
    filter_glob: StringProperty(default="*.zip", options={"HIDDEN"})
    wind: BoolProperty(name="Wind", default=True, description="Sway in the wind, with geometry nodes")
    levels: BoolProperty(name="All levels of detail", default=True, description="Otherwise only the nearest")
    colliders: BoolProperty(name="Collision capsules", default=True)

    def execute(self, context):
        try:
            made = kit.import_zip(context, self.filepath, wind=self.wind, levels=self.levels, colliders=self.colliders)
        except kit.KitError as e:
            self.report({"ERROR"}, str(e))
            return {"CANCELLED"}
        self.report({"INFO"}, f"Imported {made.name}")
        return {"FINISHED"}


class ASTROBOTANY_OT_grow(bpy.types.Operator):
    bl_idname = "astrobotany.grow"
    bl_label = "Grow a plant"
    bl_description = "Grow a new plant with AstrobotanyJS on this computer. Takes about ten to thirty seconds"
    bl_options = {"REGISTER", "UNDO"}

    family: StringProperty(name="Family", default="skybell")
    seed: IntProperty(name="Seed", default=1, min=0)

    def invoke(self, context, _event):
        return context.window_manager.invoke_props_dialog(self)

    def execute(self, context):
        addon = context.preferences.addons.get(__package__)
        prefs = addon.preferences if addon else None
        with tempfile.TemporaryDirectory() as folder:
            out = os.path.join(folder, "kit.zip")
            command = tool_command(prefs.folder, prefs.node, self.family.strip(), self.seed, out) if prefs else None
            if not command:
                self.report({"ERROR"}, NO_TOOL)
                return {"CANCELLED"}
            try:
                run = subprocess.run(command, capture_output=True, text=True, timeout=600)
            except FileNotFoundError:
                self.report({"ERROR"}, NO_NODE)
                return {"CANCELLED"}
            except subprocess.TimeoutExpired:
                self.report({"ERROR"}, "It took more than ten minutes, so I stopped it")
                return {"CANCELLED"}
            if run.returncode:
                self.report({"ERROR"}, run.stderr.strip() or "AstrobotanyJS could not grow it")
                return {"CANCELLED"}
            try:
                made = kit.import_zip(context, out)
            except kit.KitError as e:
                self.report({"ERROR"}, str(e))
                return {"CANCELLED"}
        self.report({"INFO"}, f"Grew {made.name}")
        return {"FINISHED"}


def _plants(_self, _context):
    return [(c.name, c.name, "") for c in bpy.data.collections if "astrobotany" in c] or [("", "Import a plant first", "")]


class ASTROBOTANY_OT_scatter(bpy.types.Operator):
    bl_idname = "astrobotany.scatter"
    bl_label = "Scatter on the active object"
    bl_description = "Cover the active mesh with copies of an imported plant, as instances"
    bl_options = {"REGISTER", "UNDO"}

    plant: EnumProperty(name="Plant", items=_plants)
    density: FloatProperty(name="Plants per square metre", default=0.05, min=0.0, soft_max=5.0)
    level: IntProperty(name="Level of detail", default=1, min=0, max=8)
    seed: IntProperty(name="Seed", default=0)
    smallest: FloatProperty(name="Smallest", default=0.7, min=0.01)
    largest: FloatProperty(name="Largest", default=1.3, min=0.01)
    steepest: FloatProperty(name="Steepest ground", default=0.7, min=0.0, max=1.5708, subtype="ANGLE")

    @classmethod
    def poll(cls, context):
        return context.active_object is not None and context.active_object.type == "MESH"

    def invoke(self, context, _event):
        return context.window_manager.invoke_props_dialog(self)

    def execute(self, context):
        plant = bpy.data.collections.get(self.plant)
        if not plant:
            self.report({"ERROR"}, "Import a plant first")
            return {"CANCELLED"}
        scatter.scatter(context.active_object, plant, density=self.density, level=self.level, seed=self.seed, scales=(self.smallest, self.largest), steepest=self.steepest)
        return {"FINISHED"}


class ASTROBOTANY_PT_panel(bpy.types.Panel):
    bl_label = "Astrobotany"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Astrobotany"

    def draw(self, _context):
        self.layout.operator("astrobotany.import_kit", icon="IMPORT")
        self.layout.operator("astrobotany.grow", icon="OUTLINER_OB_CURVES")
        self.layout.operator("astrobotany.scatter", icon="PARTICLES")


def _menu(self, _context):
    self.layout.operator("astrobotany.import_kit", text="Astrobotany kit (.zip)")


CLASSES = (AstrobotanyPreferences, ASTROBOTANY_OT_import, ASTROBOTANY_OT_grow, ASTROBOTANY_OT_scatter, ASTROBOTANY_PT_panel)


def register():
    for c in CLASSES:
        bpy.utils.register_class(c)
    bpy.types.TOPBAR_MT_file_import.append(_menu)


def unregister():
    bpy.types.TOPBAR_MT_file_import.remove(_menu)
    for c in reversed(CLASSES):
        bpy.utils.unregister_class(c)
