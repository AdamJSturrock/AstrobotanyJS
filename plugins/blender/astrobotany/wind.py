"""The wind (sway() in src/motion.js of AstrobotanyJS) as geometry nodes, and the travelling light (signal()) as shader nodes."""
import math

import bpy

from .graph import Value, mix, new_inputs, tidy

TAU = math.tau
WIND, LIGHT = "Astrobotany wind", "Astrobotany light"
FLOAT, SHAPE, ANGLE = "NodeSocketFloat", "NodeSocketGeometry", "NodeSocketFloat"


def wind_group():
    """The shared node group. Strength, speed and direction are for you; the rest comes from the kit."""
    old = bpy.data.node_groups.get(WIND)
    if old:
        return old
    tree = bpy.data.node_groups.new(WIND, "GeometryNodeTree")
    tree.is_modifier = True
    inputs, v = new_inputs(tree, {
        "Geometry": (SHAPE, None, None, None), "Strength": (FLOAT, 1.0, 0.0, 5.0), "Speed": (FLOAT, 1.0, 0.0, 5.0), "Direction": (ANGLE, -0.4, -TAU, TAU),
        "Water": (FLOAT, 0.0, 0.0, 1.0), "Height": (FLOAT, 1.0, 0.0, 1e4), "Swing": (FLOAT, 1.0, 0.0, 1e4), "Restless": (FLOAT, 0.0, 0.0, 4.0), "Wave": (FLOAT, 0.0, 0.0, 1.0), "Signal": (FLOAT, 0.3, -4.0, 4.0),
    })
    tree.interface.new_socket("Geometry", in_out="OUTPUT", socket_type=SHAPE)

    def node(kind, **settings):
        n = tree.nodes.new(kind)
        for k, x in settings.items():
            setattr(n, k, x)
        return n

    def stored(name):
        n = node("GeometryNodeInputNamedAttribute", data_type="FLOAT")
        n.inputs["Name"].default_value = name
        return Value(tree, n.outputs["Attribute"])

    flex, beat, reach, phase, along = (stored(f"astro_{k}") for k in ("flex", "beat", "swing", "phase", "along"))
    t = Value(tree, node("GeometryNodeInputSceneTime").outputs["Seconds"])
    place = node("ShaderNodeSeparateXYZ")
    tree.links.new(node("GeometryNodeInputPosition").outputs[0], place.inputs[0])
    dx, dy, water, strength = v["Direction"].cos(), v["Direction"].sin(), v["Water"], v["Strength"]
    clock = t * v["Speed"]
    travel = (Value(tree, place.outputs["X"]) * dx + Value(tree, place.outputs["Y"]) * dy) * 0.35

    def surge(time, ph):
        wet = (time * 1.15 - travel + ph).sin() * 0.75 + (time * 0.47 - travel * 0.6 + ph * 2.0).sin() * 0.35
        dry = (time * 1.5 - travel * 2.0 + ph).sin() * 0.34 + (time * 3.7 - travel * 3.0 + ph * 3.0).sin() * 0.16 + 0.42
        return mix(dry, wet, water)

    stem = flex * flex * v["Height"] * mix(0.022, 0.055, water) * strength
    push, side = surge(clock, beat * 2.0) * stem, (clock * 0.9 + beat * TAU).sin() * stem * 0.35
    x, y = dx * push + dy * side, dy * push - dx * side  # Blender's y is glTF's -z
    amp, ph = reach * v["Swing"], phase * TAU
    a, rate = amp * along ** 1.35 * strength * mix(0.5, 1.0, water), mix(2.6, 1.5, water)
    lean, whip = surge(clock - along * (water * 0.9 + 0.25), phase * 1.2) * 0.6, (clock * rate - along * 4.6 + ph).sin() * 0.34
    lift = (clock * rate * 0.73 - along * 3.8 + ph * 1.7).cos() * 0.26
    c, u, w = amp * along ** 1.2 * v["Restless"] * 0.55, t * 0.83 + ph * 3.0, along * 3.1
    x = x + a * (dx * lean + dy * whip) + c * (u - w).sin() * (t * 0.31 + ph).cos()
    y = y + a * (dy * lean - dx * whip) - c * (u * 1.13 - w).cos() * (t * 0.27 + ph * 1.6).cos()
    z = a * lift + c * 0.7 * (u * 0.77 - w * 1.3 + ph * 2.0).sin()
    z = z + amp * along ** 1.2 * v["Wave"] * 0.6 * (((phase - t * v["Signal"] * 0.8) * TAU).sin() * 0.5 + 0.5) ** 4.0

    move, step, out = node("GeometryNodeSetPosition"), node("ShaderNodeCombineXYZ"), node("NodeGroupOutput")
    for i, k in enumerate((x, y, z)):
        tree.links.new(k.socket, step.inputs[i])
    tree.links.new(inputs.outputs["Geometry"], move.inputs["Geometry"])
    tree.links.new(step.outputs[0], move.inputs["Offset"])
    tree.links.new(move.outputs[0], out.inputs[0])
    tidy(tree)
    return tree


def light_group():
    """How bright the plant's light is at a point: waves that run up every stem, rings, winking, and a heartbeat."""
    old = bpy.data.node_groups.get(LIGHT)
    if old:
        return old
    tree = bpy.data.node_groups.new(LIGHT, "ShaderNodeTree")
    _, v = new_inputs(tree, {k: (FLOAT, x, None, None) for k, x in {"Pulse": 1.0, "Run": 0.0, "Dots": 0.0, "Ring": 0.0, "Spark": 0.0, "Signal": 0.3, "Train": 2.2, "Sharp": 0.4, "Throb": 0.0, "Tempo": 0.3}.items()})
    tree.interface.new_socket("Brightness", in_out="OUTPUT", socket_type=FLOAT)

    def stored(name):
        n = tree.nodes.new("ShaderNodeAttribute")
        n.attribute_name = f"astro_{name}"
        return Value(tree, n.outputs["Fac"])

    clock = tree.nodes.new("ShaderNodeValue")
    clock.label = "Seconds"
    # A plain expression, so it runs without allowing scripts.
    drive = clock.outputs[0].driver_add("default_value").driver
    drive.type = "SCRIPTED"
    fps = bpy.context.scene.render.fps / bpy.context.scene.render.fps_base
    drive.expression = f"frame / {fps:g}"
    t, flex, phase, along = Value(tree, clock.outputs[0]), stored("flex"), stored("phase"), stored("along")

    def bump(x, k):
        return ((x * TAU).sin() * 0.5 + 0.5).larger(0.0) ** k

    def beat(a, w, f):
        return f.smooth(a, a + w * 0.3) * (1.0 - f.smooth(a + w * 0.3, a + w))

    path = flex + along * 0.45
    total = (v["Run"] + v["Dots"] + v["Ring"] + v["Spark"]).larger(1.0)
    run, dots, ring, spark = (v[k] / total for k in ("Run", "Dots", "Ring", "Spark"))
    sharp, signal = v["Sharp"], v["Signal"]
    flow = bump(path * v["Train"] - t * signal, sharp * sharp * 40.0 + 2.0) * (sharp * 1.6 + 1.6)
    dart = bump(path * v["Train"] * 1.7 - t * signal * ((phase * 7.3).fract() * 0.9 + 0.7) + phase * 5.0, 60.0) * 4.0
    crest = bump(phase - t * signal * 0.8, 4.0) * 2.2 + 0.12
    wink = bump(t * signal * (phase * 2.0 + 0.6) + phase * 17.0, 14.0) * 3.0 + 0.1
    f = (t * v["Tempo"] - flex * 0.12).fract()
    knock = beat(0.0, 0.28, f).larger(beat(0.24, 0.42, f) * 0.7)
    light = (1.0 - run - dots - ring - spark) + run * (flow + 0.12) + dots * (dart + 0.08) + ring * crest + spark * wink
    light = light * (1.0 - v["Throb"] * 0.6 + v["Throb"] * 1.6 * knock)
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(mix(1.0, light, v["Pulse"]).socket, out.inputs[0])
    tidy(tree)
    return tree
