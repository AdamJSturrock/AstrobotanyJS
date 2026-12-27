@tool
class_name AstrobotanyKit
extends RefCounted
## Turns a kit from AstrobotanyJS (docs/ENGINES.md there) into a scene: levels of detail, wind and glow, collision capsules.
## var made: Dictionary = await AstrobotanyKit.import_zip("/path/kit.zip")  ->  { ok, scene, error }

const VERSION := 1 ## The newest kit.json this addon reads.
const HERE := "res://addons/astrobotany/"
const MAPS := { "baseColor": "colour_map", "emissive": "light_map", "orm": "orm_map", "normal": "normal_map" } ## A kit's pictures by name, and the shader's.
const GENERATE_TANGENTS := 8 ## What EditorSceneFormatImporter calls IMPORT_GENERATE_TANGENT_ARRAYS, which games do not have.

static func _no(why: String) -> Dictionary:
	return { "ok": false, "error": why, "scene": "" }

## Unpacks a kit under folder and builds its scene there.
static func import_zip(zip: String, folder := "res://astrobotany") -> Dictionary:
	var reader := ZIPReader.new()
	if reader.open(zip) != OK:
		return _no("%s is not a zip file I can open." % zip)
	var names := reader.get_files()
	if not names.has("kit.json"):
		return _no("There is no kit.json in it. Export an engine kit from AstrobotanyJS again: kits made before December 2026 have none.")
	var kit = JSON.parse_string(reader.read_file("kit.json").get_string_from_utf8())
	var bad := _wrong(kit)
	if bad != "":
		return _no(bad)
	var dir := folder.path_join(kit["stem"])
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dir))
	for file in names:
		# Only plain names: a zip must not write outside its own folder. The loose scripts of other engines stay out.
		if file.contains("/") or file.contains("\\") or not file.get_extension() in ["json", "glb", "wav", "png"]:
			continue
		var out := FileAccess.open(dir.path_join(file + ".bytes" if file.ends_with(".glb") else file), FileAccess.WRITE)
		if out == null:
			return _no("I cannot write in %s." % dir)
		out.store_buffer(reader.read_file(file)) # .glb.bytes, so Godot does not import each level a second time by itself
		out.close()
	reader.close()
	var pictures := PackedStringArray()
	for lod: Dictionary in kit["lods"]:
		pictures.append_array(_pictures(dir, lod["file"]))
	if Engine.is_editor_hint():
		await _imported(pictures)
	var made := build(dir)
	if made["ok"]: # the scene holds the meshes now
		for lod: Dictionary in kit["lods"]:
			DirAccess.remove_absolute(ProjectSettings.globalize_path(dir.path_join(lod["file"] + ".bytes")))
	return made

## Waits until Godot has found the new pictures and imported them. After a minute the importer goes on without.
static func _imported(pictures: PackedStringArray) -> void:
	var files := EditorInterface.get_resource_filesystem()
	var tree := Engine.get_main_loop() as SceneTree
	var began := Time.get_ticks_msec()
	var asked := -1000
	while Time.get_ticks_msec() - began < 60000:
		if Array(pictures).all(func(f: String) -> bool: return ResourceLoader.exists(f)):
			return
		if not files.is_scanning() and Time.get_ticks_msec() - asked > 1000:
			asked = Time.get_ticks_msec()
			files.scan()
		await tree.process_frame

## Writes the PNGs inside a GLB beside it, as they are.
static func _pictures(dir: String, file: String) -> PackedStringArray:
	var made := PackedStringArray()
	var bytes := FileAccess.get_file_as_bytes(dir.path_join(file + ".bytes"))
	if bytes.size() < 28 or bytes.decode_u32(0) != 0x46546C67:
		return made
	var length := bytes.decode_u32(12)
	var gltf = JSON.parse_string(bytes.slice(20, 20 + length).get_string_from_utf8())
	if typeof(gltf) != TYPE_DICTIONARY:
		return made
	for image: Dictionary in gltf.get("images", []):
		if not MAPS.has(image.get("name", "")) or not image.has("bufferView"):
			continue
		var view: Dictionary = gltf["bufferViews"][int(image["bufferView"])]
		var from := 28 + length + int(view.get("byteOffset", 0))
		var out := FileAccess.open(_picture(dir, file, image["name"]), FileAccess.WRITE)
		if out:
			out.store_buffer(bytes.slice(from, from + int(view["byteLength"])))
			made.append(_picture(dir, file, image["name"]))
	return made

static func _picture(dir: String, file: String, name: String) -> String:
	return dir.path_join("%s_%s.png" % [file.get_basename(), name])

static func _wrong(kit) -> String:
	if typeof(kit) != TYPE_DICTIONARY or kit.get("format", "") != "astrobotany-kit":
		return "kit.json is not from AstrobotanyJS."
	if int(kit.get("version", 0)) < 1 or int(kit["version"]) > VERSION:
		return "This kit is version %s and this addon reads up to %d. Update the addon." % [kit.get("version", "?"), VERSION]
	if not RegEx.create_from_string("^[a-z0-9][a-z0-9-]*$").search(str(kit.get("stem", ""))) or kit.get("lods", []).is_empty():
		return "kit.json is damaged: export the kit again."
	return ""

## Builds <stem>.tscn from an unpacked kit folder.
static func build(dir: String) -> Dictionary:
	var kit = JSON.parse_string(FileAccess.get_file_as_string(dir.path_join("kit.json")))
	var bad := _wrong(kit)
	if bad != "":
		return _no(bad)
	var root := Node3D.new()
	root.name = str(kit["name"]).validate_node_name()
	root.set_script(load(HERE + "plant.gd"))
	root.set_meta("astrobotany", { "family": kit["family"], "seed": kit["seed"], "height": kit["height"] })
	var lods: Array = kit["lods"]
	var from := 0.0
	for i in lods.size():
		var lod: Dictionary = lods[i]
		var level := _level(dir, kit, lod, i)
		if level == null:
			root.free()
			return _no("%s cannot be read." % lod["file"])
		level.name = "LOD%d" % i
		root.add_child(level)
		var until := float(lod["until"])
		for m: MeshInstance3D in level.find_children("*", "MeshInstance3D", true, false):
			m.visibility_range_begin = from
			m.visibility_range_begin_margin = from * 0.05
			m.visibility_range_end = until
			m.visibility_range_end_margin = until * 0.05
			m.extra_cull_margin = float(kit["wind"]["swing"]) * 0.4 # the shader moves it past its box
		from = until
	if kit.get("colliders") != null:
		var body := _colliders(dir.path_join(kit["colliders"]))
		if body:
			root.add_child(body)
	_own(root, root)
	var scene := PackedScene.new()
	scene.pack(root)
	root.free()
	var path := dir.path_join(str(kit["stem"]) + ".tscn")
	if ResourceSaver.save(scene, path) != OK:
		return _no("I cannot save %s." % path)
	scene.take_over_path(path)
	return { "ok": true, "error": "", "scene": path }

static func _own(node: Node, root: Node) -> void:
	for c in node.get_children():
		c.owner = root
		_own(c, root)

static func _level(dir: String, kit: Dictionary, lod: Dictionary, i: int) -> Node3D:
	var state := GLTFState.new()
	state.handle_binary_image = GLTFState.HANDLE_BINARY_DISCARD_TEXTURES # they are files already
	var doc := GLTFDocument.new()
	var bytes := FileAccess.get_file_as_bytes(dir.path_join(str(lod["file"]) + ".bytes"))
	if kit["moves"] == "shapes":
		bytes = _without_shapes(bytes)
	if bytes.is_empty() or doc.append_from_buffer(bytes, "", state, GENERATE_TANGENTS) != OK:
		return null
	var grown := doc.generate_scene(state)
	if grown == null:
		return null
	var shader_moves: bool = kit["moves"] != "bones"
	var maps := {}
	var holder := Node3D.new()
	for node in grown.find_children("*", "", true, false) + [grown]:
		var mesh: Mesh = null
		if node is ImporterMeshInstance3D:
			mesh = node.mesh.get_mesh()
		elif node is MeshInstance3D:
			mesh = node.mesh
		if mesh == null:
			continue
		for s in mesh.get_surface_count():
			mesh.surface_set_material(s, _material(dir, kit, lod, mesh.surface_get_material(s), maps, shader_moves))
		var file := dir.path_join("%s_LOD%d_%s.res" % [kit["stem"], i, str(node.name).validate_filename()])
		ResourceSaver.save(mesh, file, ResourceSaver.FLAG_COMPRESS)
		mesh.take_over_path(file)
		if shader_moves:
			var m := MeshInstance3D.new()
			m.name = node.name
			m.mesh = mesh
			m.transform = _within(node, grown)
			holder.add_child(m)
		elif node is ImporterMeshInstance3D: # what the editor gets: not for drawing, so a real one takes its place
			var m := MeshInstance3D.new()
			m.mesh = mesh
			m.skin = node.skin
			m.skeleton = node.skeleton_path
			m.transform = node.transform
			var its: StringName = node.name
			node.replace_by(m)
			node.free()
			m.name = its
		elif node is MeshInstance3D:
			node.mesh = mesh
	if shader_moves:
		grown.free()
		return holder
	# A skeleton: the imported tree stays as it is, with its clips.
	holder.free()
	return grown

## Takes the shape keys and clips out of a GLB. A kit exported without bones brings its loop as shape keys: heavy, and the wind does that here.
static func _without_shapes(bytes: PackedByteArray) -> PackedByteArray:
	if bytes.size() < 28:
		return bytes
	var length := bytes.decode_u32(12)
	var page = JSON.parse_string(bytes.slice(20, 20 + length).get_string_from_utf8())
	if typeof(page) != TYPE_DICTIONARY:
		return bytes
	page.erase("animations")
	for mesh: Dictionary in page.get("meshes", []):
		mesh.erase("weights")
		for part: Dictionary in mesh["primitives"]:
			part.erase("targets")
	var text := JSON.stringify(page, "", false, true).to_utf8_buffer()
	while text.size() % 4 != 0:
		text.append(32)
	var out := bytes.slice(0, 20)
	out.encode_u32(8, bytes.size() - length + text.size())
	out.encode_u32(12, text.size())
	out.append_array(text)
	out.append_array(bytes.slice(20 + length))
	return out

static func _within(node: Node, top: Node) -> Transform3D:
	var t := Transform3D.IDENTITY
	while node != null and node != top:
		if node is Node3D:
			t = node.transform * t
		node = node.get_parent()
	return t

static func _material(dir: String, kit: Dictionary, lod: Dictionary, from: Material, maps: Dictionary, moving: bool) -> ShaderMaterial:
	var old := from as BaseMaterial3D
	var kind := str(from.resource_name) if from else "flesh"
	var glass: bool = kind in kit["materials"]["glass"]
	var thin: bool = kind in kit["materials"]["thin"] or kind.ends_with("tissue") or lod.has("cards")
	var m := ShaderMaterial.new()
	m.resource_name = kind
	m.shader = load(HERE + ("plant_glass.gdshader" if glass else "plant_thin.gdshader" if thin else "plant_solid.gdshader"))
	for key: String in MAPS:
		var tex := _map(_picture(dir, lod["file"], key), key == "normal", maps)
		if tex:
			m.set_shader_parameter(MAPS[key], tex)
	if old:
		m.set_shader_parameter("tint", old.albedo_color)
		m.set_shader_parameter("light_tint", old.emission if old.emission_enabled else Color.BLACK)
		m.set_shader_parameter("rough_metal", Vector2(old.roughness, old.metallic))
	if lod.has("cards"):
		m.set_shader_parameter("cutoff", float(lod.get("alphaCutoff", 0.4)))
	var wind: Dictionary = kit["wind"]
	var glow: Dictionary = kit["glow"]
	m.set_shader_parameter("height", kit["height"])
	m.set_shader_parameter("wind_strength", 1.0 if moving else 0.0)
	m.set_shader_parameter("signal_speed", glow["signal"])
	m.set_shader_parameter("lights", Vector4(glow["run"], glow["dots"], glow["ring"], glow["spark"]))
	for key in ["swing", "water", "restless", "wave"]:
		m.set_shader_parameter(key, wind[key])
	for key in ["train", "sharp", "throb", "tempo"]:
		m.set_shader_parameter(key, glow[key])
	return m

## A picture of a level: what the editor made of the PNG, or outside the editor the PNG itself. Null when the kit has none.
static func _map(file: String, bumps: bool, maps: Dictionary) -> Texture2D:
	if maps.has(file):
		return maps[file]
	var out: Texture2D = null
	if ResourceLoader.exists(file):
		out = load(file) as Texture2D
	elif FileAccess.file_exists(file):
		var image := Image.new()
		if image.load_png_from_buffer(FileAccess.get_file_as_bytes(file)) == OK:
			image.generate_mipmaps(bumps)
			out = ImageTexture.create_from_image(image)
			ResourceSaver.save(out, file.get_basename() + ".res", ResourceSaver.FLAG_COMPRESS)
			out.take_over_path(file.get_basename() + ".res")
	maps[file] = out
	return out

static func _colliders(path: String) -> StaticBody3D:
	var list = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(list) != TYPE_ARRAY or list.is_empty():
		return null
	var body := StaticBody3D.new()
	body.name = "Colliders"
	for c: Dictionary in list:
		var shape := CapsuleShape3D.new()
		shape.radius = float(c["radius"])
		shape.height = maxf(float(c["height"]), shape.radius * 2.0)
		var one := CollisionShape3D.new()
		one.name = str(c["name"]).validate_node_name()
		one.shape = shape
		var axis := Vector3(c["axis"][0], c["axis"][1], c["axis"][2]).normalized()
		if axis.dot(Vector3.UP) < -0.9999:
			axis = Vector3.UP # a capsule is the same upside down
		one.basis = Basis(Quaternion(Vector3.UP, axis))
		one.position = Vector3(c["center"][0], c["center"][1], c["center"][2])
		body.add_child(one)
	return body
