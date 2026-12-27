"""Copies of a plant over a surface, as instances, with geometry nodes."""
import bpy

from .graph import set_input, tidy

NAME = "Astrobotany scatter"


def scatter_group():
    old = bpy.data.node_groups.get(NAME)
    if old:
        return old
    tree = bpy.data.node_groups.new(NAME, "GeometryNodeTree")
    tree.is_modifier = True
    for name, kind, value in (("Geometry", "NodeSocketGeometry", None), ("Plant", "NodeSocketCollection", None), ("Density", "NodeSocketFloat", 0.05), ("Seed", "NodeSocketInt", 0),
                              ("Smallest", "NodeSocketFloat", 0.7), ("Largest", "NodeSocketFloat", 1.3), ("Steepest", "NodeSocketFloat", 0.7)):
        s = tree.interface.new_socket(name, in_out="INPUT", socket_type=kind)
        if value is not None:
            s.default_value = value
    tree.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    new, link = tree.nodes.new, tree.links.new
    given, out = new("NodeGroupInput"), new("NodeGroupOutput")
    # Only ground that is flat enough: the angle between the surface and straight up.
    normal, up, angle, flat = new("GeometryNodeInputNormal"), new("ShaderNodeVectorMath"), new("ShaderNodeMath"), new("FunctionNodeCompare")
    up.operation, up.inputs[1].default_value = "DOT_PRODUCT", (0, 0, 1)
    angle.operation, flat.data_type, flat.operation = "ARCCOSINE", "FLOAT", "LESS_EQUAL"
    link(normal.outputs[0], up.inputs[0])
    link(up.outputs["Value"], angle.inputs[0])
    link(angle.outputs[0], flat.inputs[0])
    link(given.outputs["Steepest"], flat.inputs[1])
    points, plant, put = new("GeometryNodeDistributePointsOnFaces"), new("GeometryNodeCollectionInfo"), new("GeometryNodeInstanceOnPoints")
    turn, size, spin = new("FunctionNodeRandomValue"), new("FunctionNodeRandomValue"), new("ShaderNodeCombineXYZ")
    for n in (turn, size):
        n.data_type = "FLOAT"
        link(given.outputs["Seed"], n.inputs["Seed"])
    lows, highs = ([s for s in n.inputs if s.name == k and s.type == "VALUE"][0] for n, k in ((turn, "Min"), (turn, "Max")))
    lows.default_value, highs.default_value = 0.0, 6.2832
    link(given.outputs["Smallest"], [s for s in size.inputs if s.name == "Min" and s.type == "VALUE"][0])
    link(given.outputs["Largest"], [s for s in size.inputs if s.name == "Max" and s.type == "VALUE"][0])
    value = lambda n: [s for s in n.outputs if s.type == "VALUE"][0]
    link(value(turn), spin.inputs["Z"])
    link(given.outputs["Geometry"], points.inputs["Mesh"])
    link(flat.outputs[0], points.inputs["Selection"])
    link(given.outputs["Density"], points.inputs["Density"])
    link(given.outputs["Seed"], points.inputs["Seed"])
    link(given.outputs["Plant"], plant.inputs[0])
    link(points.outputs["Points"], put.inputs["Points"])
    link(plant.outputs[0], put.inputs["Instance"])
    link(spin.outputs[0], put.inputs["Rotation"])
    link(value(size), put.inputs["Scale"])
    join = new("GeometryNodeJoinGeometry")
    link(put.outputs[0], join.inputs[0])
    link(given.outputs["Geometry"], join.inputs[0])
    link(join.outputs[0], out.inputs[0])
    tidy(tree)
    return tree


def scatter(ground, plant, density=0.05, level=1, seed=0, scales=(0.7, 1.3), steepest=0.7):
    """Adds the scatter to a mesh object. plant: the collection an import made. Returns the modifier."""
    levels = [c for c in plant.children if "astrobotany_level" in c]
    source = levels[min(level, len(levels) - 1)]
    m = ground.modifiers.new(f"Scatter {plant.name}", "NODES")
    m.node_group = scatter_group()
    for k, x in (("Plant", source), ("Density", density), ("Seed", seed), ("Smallest", scales[0]), ("Largest", scales[1]), ("Steepest", steepest)):
        set_input(m, k, x)
    ground.update_tag()
    return m
