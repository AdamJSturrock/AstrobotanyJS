@tool
class_name AstrobotanyPlant
extends Node3D
## An imported plant. The dials reach every material of this plant, and of every other copy that shares them.

@export_range(0.0, 3.0) var wind := 1.0:
	set(v):
		wind = v
		_set_all("wind_strength", v)
@export_range(-180.0, 180.0, 1.0, "degrees") var wind_direction := 23.0:
	set(v):
		wind_direction = v
		_set_all("wind_angle", deg_to_rad(v))
@export_range(0.0, 12.0) var glow := 3.0:
	set(v):
		glow = v
		_set_all("glow", v)
@export_range(0.0, 1.0) var pulse := 1.0:
	set(v):
		pulse = v
		_set_all("pulse", v)

func _ready() -> void:
	# Kits with bones or shape keys bring a clip instead of the wind shader.
	if Engine.is_editor_hint():
		return
	for player: AnimationPlayer in find_children("*", "AnimationPlayer", true, false):
		for clip in ["Wind", "Loop"]:
			if player.has_animation(clip):
				player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
				player.play(clip)
				player.seek(fmod(absf(global_position.x * 1.7 + global_position.z * 2.3), player.current_animation_length), true)
				break

func _set_all(key: String, value: float) -> void:
	for m: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		if m.mesh == null or (key == "wind_strength" and m.skeleton != NodePath("") and m.get_node_or_null(m.skeleton) is Skeleton3D):
			continue
		for s in m.mesh.get_surface_count():
			var mat := m.mesh.surface_get_material(s) as ShaderMaterial
			if mat:
				mat.set_shader_parameter(key, value)
