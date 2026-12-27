@tool
class_name AstrobotanyScatter
extends Node3D
## Many copies of imported plants, drawn with MultiMesh in square chunks, each chunk with its own levels of detail.

@export var plants: Array[PackedScene] = [] ## Scenes made by the importer.
@export var area := Vector2(40, 40) ## Metres, centred on this node.
@export_range(1, 200000) var count := 400
@export var seed := 1
@export var scales := Vector2(0.7, 1.3)
@export_range(0.0, 90.0) var steepest := 40.0 ## Degrees: nothing grows on ground steeper than this.
@export_range(4.0, 128.0) var chunk := 16.0 ## Metres. Smaller chunks change level more exactly and cost more draws.
@export var on_ground := true ## Drop each plant on the collision under it. Off: all stand at this node's height.
@export_flags_3d_physics var ground_mask := 1
@export var collide := false ## Give every copy its collision capsules.
@export_tool_button("Scatter", "RandomNumberGenerator") var go := scatter
@export_tool_button("Clear", "Clear") var wipe := clear

func clear() -> void:
	for c in get_children():
		if c.has_meta("scattered"):
			remove_child(c)
			c.queue_free()

## Fills the area again. Returns how many plants stand. Call it after the ground is in the scene.
func scatter() -> int:
	clear()
	if plants.is_empty():
		push_warning("Scatter: add an imported plant to 'plants' first.")
		return 0
	var rng := RandomNumberGenerator.new()
	rng.seed = seed
	var kinds := plants.map(_kind)
	var cells := {}
	var stood := 0
	for i in count:
		var kind := rng.randi_range(0, kinds.size() - 1)
		var at := Vector3((rng.randf() - 0.5) * area.x, 0.0, (rng.randf() - 0.5) * area.y)
		var turn := rng.randf() * TAU
		var size := rng.randf_range(scales.x, scales.y)
		if on_ground:
			var hit := _ground(at)
			if hit.is_empty() or rad_to_deg(hit["normal"].angle_to(Vector3.UP)) > steepest:
				continue
			at = to_local(hit["position"])
		var cell := Vector3i(floori(at.x / chunk), floori(at.z / chunk), kind)
		if not cells.has(cell):
			cells[cell] = []
		cells[cell].append(Transform3D(Basis(Vector3.UP, turn).scaled(Vector3.ONE * size), at))
		stood += 1
	for cell: Vector3i in cells:
		_chunk(cell, kinds[cell.z], cells[cell])
	return stood

func _ground(at: Vector3) -> Dictionary:
	var from := to_global(at)
	var ray := PhysicsRayQueryParameters3D.create(from + Vector3.UP * 500.0, from + Vector3.DOWN * 500.0, ground_mask)
	return get_world_3d().direct_space_state.intersect_ray(ray)

## What a scene is made of: its meshes with their ranges, and its capsules.
func _kind(scene: PackedScene) -> Dictionary:
	var node := scene.instantiate()
	var parts := []
	for m: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		parts.append({ "mesh": m.mesh, "at": _within(m, node), "from": m.visibility_range_begin, "until": m.visibility_range_end, "margin": m.extra_cull_margin })
	var shapes := []
	for c: CollisionShape3D in node.find_children("*", "CollisionShape3D", true, false):
		shapes.append({ "shape": c.shape, "at": _within(c, node) })
	node.free()
	return { "parts": parts, "shapes": shapes }

func _within(node: Node, top: Node) -> Transform3D:
	var t := Transform3D.IDENTITY
	while node != top:
		if node is Node3D:
			t = node.transform * t
		node = node.get_parent()
	return t

func _chunk(cell: Vector3i, kind: Dictionary, places: Array) -> void:
	var holder := Node3D.new()
	holder.name = "Chunk_%d_%d_%d" % [cell.x, cell.y, cell.z]
	holder.set_meta("scattered", true)
	add_child(holder)
	# Each chunk stands in its own middle: Godot measures the distance for levels of detail from there.
	var middle := Vector3.ZERO
	for p: Transform3D in places:
		middle += p.origin / places.size()
	holder.position = middle
	for part: Dictionary in kind["parts"]:
		var many := MultiMesh.new()
		many.transform_format = MultiMesh.TRANSFORM_3D
		many.mesh = part["mesh"]
		many.instance_count = places.size()
		for i in places.size():
			many.set_instance_transform(i, Transform3D(places[i].basis, places[i].origin - middle) * part["at"])
		var m := MultiMeshInstance3D.new()
		m.multimesh = many
		m.visibility_range_begin = part["from"]
		m.visibility_range_begin_margin = part["from"] * 0.05
		m.visibility_range_end = part["until"]
		m.visibility_range_end_margin = part["until"] * 0.05
		m.extra_cull_margin = part["margin"]
		holder.add_child(m)
	if collide:
		var body := StaticBody3D.new()
		holder.add_child(body)
		for p: Transform3D in places:
			for s: Dictionary in kind["shapes"]:
				var one := CollisionShape3D.new()
				one.shape = _sized(s["shape"], p.basis.get_scale().x)
				one.transform = Transform3D(p.basis.orthonormalized() * s["at"].basis, p.origin - middle + p.basis * s["at"].origin)
				body.add_child(one)
	if is_inside_tree() and Engine.is_editor_hint() and get_tree().edited_scene_root:
		_keep(holder, get_tree().edited_scene_root)

## Physics shapes must not be scaled, so a larger plant gets a larger capsule.
func _sized(shape: CapsuleShape3D, by: float) -> CapsuleShape3D:
	var c := CapsuleShape3D.new()
	c.radius = shape.radius * by
	c.height = shape.height * by
	return c

func _keep(node: Node, root: Node) -> void:
	node.owner = root
	for c in node.get_children():
		_keep(c, root)
