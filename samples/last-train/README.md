# Last Train

A two-choice story about a lost key. Open this folder in Godot 4.7 and press F5. Pocket the key, close the game, and open it again. The woman with the silver box should still be there. Offer her the key to hear about the old station chime, then restart and try handing it to the guard.

The script stores choice IDs instead of screen text or button positions. A save can resume only if each ID is reachable from the preceding scene. Try replacing the second choice in a copy of the save with one from the other branch. The game asks before it replaces an unreadable save. The temporary write beside the slot is a precaution against partial writes, not a guarantee against power loss.

## Reproduce the checks

Run from this directory with the Godot executable on PATH.

```sh
godot --headless --script check.gd
```

The test uses its own slot. It covers all four paths, eight reloads, five invalid saves at four endings, a detached button signal, a scene recreated mid-story and a restart. Five scenes are instantiated at each of 320×568, 390×844 and 740×360 logical pixels. Checks cover horizontal control bounds, button minimum size and portrait vertical fit. Landscape allows vertical scrolling.

Tested with Godot 4.7 stable on Windows in headless mode. The checks exercise signals and layout geometry. Physical taps, device insets, OS suspension and mobile export are untested.
