# Tideprint · English and Japanese UI regression check

17 December 2026 · [Run data and SHA-256 hashes](locale-runs.json)

All eight runs finished the same six puzzles in 3, 4, 4, 5, 7 and 8 moves respectively. Each results dialog had zero horizontal overflow and closed on the first click.

## Repeat the check

1. Save index.html, press.css, press.js and plates.js from [English](../tideprint/) and [Japanese](../tideprint-ja/) builds in separate folders and compare their hashes with the run data.
2. Open each local page in Playwright at 390 × 844 and 1280 × 844 CSS pixels in both Chromium and Firefox. Block HTTPS requests and monitor uncaught page errors through the appearance of the final dialog.
3. Use the on-screen controls. After each solve, check the move counter, feedback prefix (Clean or 最短) and that document scroll width does not exceed viewport width. Advance.
4. Verify that exactly one dialog opens, measure scroll width minus client width, click its button and check that it closes.

<details><summary>Puzzle spoilers · click sequences</summary>

U, D, L and R are directions. X selects red.

1. DLL
2. RDXUL
3. DLLXU
4. RRXDDL
5. ULLXDDLL
6. UULLXUULL

</details>

Coverage is limited to one solution path in standalone builds. Translation quality, individual text truncation, physical devices and iframe behavior were outside this check.
