"""Unreal runs this when the editor starts: it adds Tools > Astrobotany."""
import unreal


def add_menu():
    tools = unreal.ToolMenus.get().extend_menu("LevelEditor.MainMenu.Tools")
    tools.add_section("Astrobotany", "Astrobotany")
    for name, label, tip, call in (
        ("AstrobotanyImport", "Import new plant kits", "Imports every kit in the project's AstrobotanyKits folder that is not in yet", "import_new()"),
        ("AstrobotanyAgain", "Import all plant kits again", "Imports every kit in the project's AstrobotanyKits folder, over what is there", "import_new(again=True)"),
    ):
        entry = unreal.ToolMenuEntry(name=name, type=unreal.MultiBlockType.MENU_ENTRY)
        entry.set_label(label)
        entry.set_tool_tip(tip)
        entry.set_string_command(unreal.ToolMenuStringCommandType.PYTHON, "", f"import astrobotany; astrobotany.{call}")
        tools.add_menu_entry("Astrobotany", entry)
    unreal.ToolMenus.get().refresh_all_widgets()


add_menu()
