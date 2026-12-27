@tool
extends EditorPlugin
## The Astrobotany dock: import a kit, or grow one here when node and AstrobotanyJS are on this computer.

const TOOL := "astrobotany/tool_folder"
const NODE := "astrobotany/node_command"
var dock: VBoxContainer
var said: Label
var family: LineEdit
var seed_box: SpinBox
var picker: EditorFileDialog
var worker: Thread

func _enter_tree() -> void:
	var settings := EditorInterface.get_editor_settings()
	for pair in [[TOOL, "", PROPERTY_HINT_GLOBAL_DIR], [NODE, "node", PROPERTY_HINT_NONE]]:
		if not settings.has_setting(pair[0]):
			settings.set_setting(pair[0], pair[1])
		settings.set_initial_value(pair[0], pair[1], false)
		settings.add_property_info({ "name": pair[0], "type": TYPE_STRING, "hint": pair[2] })
	dock = VBoxContainer.new()
	dock.name = "Astrobotany"
	_button("Import a kit...", func() -> void: picker.popup_centered_ratio(0.6))
	dock.add_child(HSeparator.new())
	family = LineEdit.new()
	family.placeholder_text = "Family, like skybell"
	dock.add_child(family)
	seed_box = SpinBox.new()
	seed_box.max_value = 4294967295.0
	seed_box.value = 1
	seed_box.prefix = "Seed"
	dock.add_child(seed_box)
	_button("Grow it", _grow)
	said = Label.new()
	said.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dock.add_child(said)
	add_control_to_dock(DOCK_SLOT_LEFT_BR, dock)
	picker = EditorFileDialog.new()
	picker.file_mode = EditorFileDialog.FILE_MODE_OPEN_FILE
	picker.access = EditorFileDialog.ACCESS_FILESYSTEM
	picker.add_filter("*.zip", "AstrobotanyJS kit")
	picker.file_selected.connect(bring_in)
	EditorInterface.get_base_control().add_child(picker)

func _exit_tree() -> void:
	if worker and worker.is_started():
		worker.wait_to_finish()
	remove_control_from_docks(dock)
	dock.free()
	picker.queue_free()

func _button(text: String, does: Callable) -> void:
	var b := Button.new()
	b.text = text
	b.pressed.connect(does)
	dock.add_child(b)

func say(text: String) -> void:
	said.text = text
	print("Astrobotany: ", text)

func bring_in(zip: String) -> void:
	say("Importing...")
	var made: Dictionary = await AstrobotanyKit.import_zip(zip)
	EditorInterface.get_resource_filesystem().scan()
	say("Made %s. Drag it into your scene." % made["scene"] if made["ok"] else made["error"])

func _grow() -> void:
	if worker and worker.is_started():
		return say("Still growing the last one.")
	var settings := EditorInterface.get_editor_settings()
	var tool := str(settings.get_setting(TOOL)).path_join("tools/engine-kit.mjs")
	if not FileAccess.file_exists(tool):
		return say("To grow plants here, download AstrobotanyJS, run npm install in it, and set Editor Settings > Astrobotany > Tool Folder to that folder. Or export an engine kit from the Studio website and import it above.")
	if family.text.strip_edges() == "":
		return say("Write a family first, like skybell.")
	var out := ProjectSettings.globalize_path("user://astrobotany-kit.zip")
	var command := [str(settings.get_setting(NODE)), PackedStringArray([tool, "--family", family.text.strip_edges(), "--seed", str(int(seed_box.value)), "--out", out, "--quiet"])]
	say("Growing. This takes about ten to thirty seconds.")
	worker = Thread.new()
	worker.start(func() -> void:
		var lines := []
		var code := OS.execute(command[0], command[1], lines, true)
		_grown.call_deferred(code, "".join(lines), out))

func _grown(code: int, text: String, out: String) -> void:
	worker.wait_to_finish()
	if code == 0:
		bring_in(out)
	elif code == -1 or code == 127:
		say("Node.js was not found. Install it from nodejs.org, or set Editor Settings > Astrobotany > Node Command to its full path.")
	else:
		say(text.strip_edges())
