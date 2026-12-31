"""Replay the published six-level route using only the public Git checkout."""
import hashlib
import json
import subprocess
from itertools import product
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ROUTES = ("DLL", "RDXUL", "DLLXU", "RRXDDL", "ULLXDDLL", "UULLXUULL")
DIRECTIONS = dict(U="up", D="down", L="left", R="right")


def export_builds(root, hashes):
    # Read committed bytes to avoid checkout-specific newline conversions.
    for lang, folder in (("en", "tideprint"), ("ja", "tideprint-ja")):
        (root / lang).mkdir()
        for name in ("index.html", "press.css", "press.js", "plates.js"):
            path = f"samples/{folder}/{name}"
            data = subprocess.check_output(["git", "show", f"HEAD:{path}"], cwd=HERE)
            if hashlib.sha256(data).hexdigest() != hashes[f"{lang}\\{name}"]:
                raise ValueError(f"Build differs from recorded snapshot: {path}")
            (root / lang / name).write_bytes(data)


def replay(page, root, lang, expected):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("https://**/*", lambda route: route.abort())
    page.goto((root / lang / "index.html").as_uri())
    for level, steps in enumerate(ROUTES, 1):
        for key in steps:
            selector = "#red" if key == "X" else f"[data-dir={DIRECTIONS[key]}]"
            page.locator(selector).click()
        expect(page.locator("#moves")).to_have_text(str(expected["moves"][level - 1]))
        feedback = page.locator("#feedback").inner_text()
        if not feedback.startswith("最短" if lang == "ja" else "Clean"):
            raise ValueError(f"Level {level}: unexpected feedback {feedback!r}")
        if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
            raise ValueError(f"Level {level}: horizontal overflow")
        page.locator("#advance").click()
    dialog = page.locator("dialog[open]")
    expect(dialog).to_have_count(1)
    overflow = dialog.evaluate("d => d.scrollWidth - d.clientWidth")
    if overflow != expected["dialogOverflow"]:
        raise ValueError(f"Dialog overflow: {overflow}px")
    dialog.locator("button").click()
    expect(dialog).to_have_count(0)
    if errors:
        raise RuntimeError(errors)


def main():
    record = json.loads((HERE / "locale-runs.json").read_bytes())
    runs = {(r["engine"], r["width"], r["language"]): r for r in record["runs"]}
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        root = Path(tmp).resolve()
        export_builds(root, record["hashes"])
        for engine in (pw.chromium, pw.firefox):
            browser = engine.launch()
            try:
                for width, lang in product((390, 1280), ("en", "ja")):
                    key = (engine.name, width, lang)
                    print("Checking", *key, flush=True)
                    page = browser.new_page(viewport={"width": width, "height": 844})
                    page.set_default_timeout(5000)
                    replay(page, root, lang, runs[key])
                    page.close()
            finally:
                browser.close()
    print("Passed 8 runs, 6 levels each.")


if __name__ == "__main__":
    main()
