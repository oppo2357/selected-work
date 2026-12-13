extends RefCounted

# Each choice ID is stable even if the visible options are translated or reordered.
const SCENES = {
    "platform": ["A silver key lies on the yellow line. The last train opens its doors.",
        {"keep": ["Pocket the key", "inside"], "leave": ["Hand it to the guard", "guard"]}],
    "inside": ["The woman by the window is trying to open a tiny silver box.",
        {"offer": ["Offer her the key", "music"], "wait": ["Wait for your stop", "quiet"]}],
    "guard": ["The guard calls down the carriage. A woman looks up from a silver box.",
        {"follow": ["Follow the guard", "music"], "board": ["Board the next car", "quiet"]}],
    "music": ["A music box plays the old station chime. For nine minutes, nobody checks the time.", {}],
    "quiet": ["At the next stop you hear three notes through the glass. The doors close on the fourth.", {}]
}
var scene_id := "platform"
var route: Array = []

func choose(key: String) -> bool:
    var options: Dictionary = SCENES[scene_id][1]
    if not options.has(key):
        return false
    scene_id = options[key][1]
    route.append(key)
    return true

func save_to(path: String) -> bool:
    # Write next to the target. Only replace the previous slot after a complete write.
    var tmp := path + ".tmp"
    var file := FileAccess.open(tmp, FileAccess.WRITE)
    if file == null:
        return false
    var ok := file.store_string(JSON.stringify({"schema": "1", "route": route}))
    file.flush()
    ok = ok and file.get_error() == OK
    file.close()
    return ok and DirAccess.rename_absolute(tmp, path) == OK

func load_from(path: String) -> bool:
    if not FileAccess.file_exists(path):
        return false
    var parser := JSON.new()
    if parser.parse(FileAccess.get_file_as_string(path)) != OK:
        return false
    var slot = parser.data
    if not slot is Dictionary or slot.get("schema") != "1" or not slot.get("route") is Array:
        return false
    var candidate := "platform"
    for key in slot.route:
        var options: Dictionary = SCENES[candidate][1]
        if not key is String or not options.has(key):
            return false
        candidate = options[key][1]
    # Never replace a running session with a partially replayed route.
    scene_id = candidate
    route = slot.route.duplicate()
    return true
