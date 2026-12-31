extends SceneTree
const Game = preload("res://main.tscn")
const Story = preload("res://story.gd")
var slot := "user://test-%d.json" % OS.get_process_id()
var failed := false

func require(condition, reason):
    if not condition:
        push_error(reason)
        failed = true

func _initialize():
    run.call_deferred()

func run():
    for path in [["keep","offer","music"],["keep","wait","quiet"],["leave","follow","music"],["leave","board","quiet"]]:
        var s = Story.new()
        for i in range(2):
            require(s.choose(path[i]), "valid choice")
            require(s.save_to(slot), "write")
            var restored = Story.new()
            require(restored.load_from(slot), "reload")
            require(restored.route == path.slice(0,i+1), "route")
            s = restored
        require(s.scene_id == path[2], "ending")
        for bad in ['{','[]','{"schema":"2","route":[]}','{"schema":"1","route":[1]}','{"schema":"1","route":["keep","follow"]}']:
            var file := FileAccess.open(slot, FileAccess.WRITE)
            file.store_string(bad)
            file.close()
            require(not s.load_from(slot), "invalid save")
            require(s.scene_id == path[2] and s.route == path.slice(0,2), "state preserved")
    var game = Game.instantiate()
    game.slot = slot
    root.add_child(game)
    await process_frame
    require(game.stack.get_child_count()==4, "recovery notice")
    game.stack.get_child(-1).pressed.emit()
    var first = game.stack.get_child(2)
    first.pressed.emit()
    first.pressed.emit()
    require(game.story.route == ["keep"], "detached button ignored")
    game.queue_free()
    await process_frame
    game = Game.instantiate()
    game.slot = slot
    root.add_child(game)
    await process_frame
    require(game.story.scene_id == "inside", "resume UI")
    game.stack.get_child(2).pressed.emit()
    require(game.story.scene_id == "music", "UI ending")
    game.stack.get_child(-1).pressed.emit()
    require(game.story.route.is_empty(), "replay")
    for dims in [Vector2i(320,568),Vector2i(390,844),Vector2i(740,360)]:
        var view := SubViewport.new()
        view.size = dims
        root.add_child(view)
        var screen = Game.instantiate()
        screen.slot = slot
        view.add_child(screen)
        for id in Story.SCENES:
            screen.story.scene_id = id
            screen.render()
            for i in range(4):
                await process_frame
            require(screen.size == Vector2(dims), "viewport size")
            for item in screen.stack.get_children():
                var edge = item.get_global_rect().end
                require(edge.x <= dims.x and item.global_position.x >= 0, "horizontal fit")
                if item is Button:
                    require(item.size.y >= 56 and item.get_minimum_size().x <= item.size.x, "button fit")
                if dims.y > dims.x:
                    require(edge.y <= dims.y, "portrait fit")
        view.queue_free()
    await process_frame
    DirAccess.remove_absolute(slot)
    if failed:
        quit(1)
        return
    print("PASS four paths, eight restores, twenty rejected loads, recovery, stale button, resume and restart")
    print("PASS five scenes at 320x568, 390x844 and 740x360")
    quit(0)
