extends Control
const Story = preload("res://story.gd")
var story = Story.new()
var slot := "user://journey.json"
var stack := VBoxContainer.new()

func _ready():
    var scroll := ScrollContainer.new()
    add_child(scroll)
    scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    var margin := MarginContainer.new()
    scroll.add_child(margin)
    margin.size_flags_horizontal = SIZE_EXPAND_FILL
    for edge in ["left","right","top","bottom"]:
        margin.add_theme_constant_override("margin_" + edge, 24)
    margin.add_child(stack)
    stack.add_theme_constant_override("separation", 18)
    if FileAccess.file_exists(slot) and not story.load_from(slot):
        render("Save unreadable. Choose Restart to replace it.", true)
    else:
        render()

func line_of_text(value, pixels, color):
    var label := Label.new()
    label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    label.text = value
    label.add_theme_font_size_override("font_size", pixels)
    label.add_theme_color_override("font_color", Color(color))
    stack.add_child(label)

func render(note := "", locked := false):
    for old in stack.get_children():
        stack.remove_child(old)
        old.queue_free()
    line_of_text("LAST TRAIN    /    23:51", 15, "ffc978")
    line_of_text(Story.SCENES[story.scene_id][0], 26, "fff6e5")
    if note:
        line_of_text(note, 16, "ffb696")
    var options: Dictionary = Story.SCENES[story.scene_id][1]
    if not locked:
        for key in options:
            action(options[key][0], key)
    if locked or options.is_empty() or note:
        action("Restart", "")

func action(title: String, key: String):
    var button := Button.new()
    button.text = title
    button.custom_minimum_size.y = 56
    stack.add_child(button)
    button.pressed.connect(advance.bind(key, button))

func advance(key: String, source: Button):
    if source.get_parent() != stack:
        return
    if key == "":
        story = Story.new()
    elif not story.choose(key):
        return
    render("" if story.save_to(slot) else "Could not save. This scene is in memory only.")
