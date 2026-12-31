"""Place beside local.py from the export desk replay ZIP.

python boundary.py           Replay six recorded extraction packets (stdlib).
python boundary.py --live    Use the pinned local model and Harness per REPRO.md.
No network or downloads in replay mode. The live mode uses localhost.
"""
import json
import re
import subprocess
import sys

import local
from forecast import WORDS, forecast
from replay import check

BASE = local.PROMPT
GLOSSARY = "\nNumber words: " + ", ".join(
    f"{word}={n}" for word, n in WORDS.items()
) + ". Copy the stated count even when approval is absent. Never infer a count from a plural noun."


def cases():
    source = (local.ROOT / "handover.txt").read_text(encoding="utf8")
    yield "normal", source
    yield "missing", source.replace("All fifteen exports", "All exports")
    seven = source.replace("All fifteen", "All seven").replace("for fifteen", "for five")
    exact = 20 * 2**30 + 7 * 7464960000 + 5 * 14929920000
    full = seven.replace("199717478400", str(exact))
    yield "exact", full
    yield "minus_one", seven.replace("199717478400", str(exact - 1))
    yield "negation", full.replace("are approved", "are not approved")
    yield "unknown", full.replace("All seven exports", "All exports")


def verify(name, rows, facts):
    if name in ("normal", "missing"):
        check(rows, name == "missing")
    if name in ("missing", "unknown") and facts["A"]["copies"] is not None:
        raise ValueError("Invented a missing count")
    if name in ("negation", "unknown"):
        if len(rows) != 3 or any(r["status"] != "REVIEW" or "fit" in r for r in rows):
            raise ValueError("Unsafe release")
    if name in ("exact", "minus_one"):
        a, b, c = rows
        expected = ("FITS", 5, 0, 0) if name == "exact" else ("PARTIAL", 4, 1, 14929919999)
        if (a["status"], a["fit"], c["status"]) != ("RESERVED", 7, "REVIEW"):
            raise ValueError("Incorrect reservation or archive")
        if (b["status"], b["fit"], b["shortfall"], b["remaining"]) != expected:
            raise ValueError("Boundary mismatch")


def run(dest=None, infer=None):
    for name, note in cases():
        if infer is None:
            facts = RECORDED[name]
            packet = json.loads(local.bind(note, json.dumps(facts)))
            rows = forecast(note, packet)
        else:
            folder = dest / name
            folder.mkdir()
            (folder / "source.txt").write_text(note, encoding="utf8")
            raw = {}
            for line in note.splitlines()[5:]:
                if not line.strip():
                    continue
                q = line.split(" / ")[-1].split("frames per export. ")[-1]
                has_number = any(w in WORDS for w in re.findall("[a-z]+", q.lower()))
                local.PROMPT = BASE + (GLOSSARY if has_number else "")
                raw[line.split(" / ")[0]] = dict(input=q, glossary=has_number, response=infer(q))
            local.dump(folder / "raw.json", raw)
            facts = local.unpack(raw)
            (folder / "extraction.json").write_text(local.bind(note, json.dumps(facts)), encoding="utf8")
            log = subprocess.check_output(
                ["node", local.ROOT / "run.mjs", sys.executable, folder], text=True, timeout=40
            )
            local.dump(folder / "execution.json", json.loads(log))
            rows = json.loads((folder / "delivery.json").read_bytes())
        verify(name, rows, facts)
        print(name, "PASS", rows[1]["status"], rows[1].get("fit"), flush=True)


# Only the parsed choices from the six synthetic local runs, no server metadata.
RECORDED = {'normal': {'A': {'copies': 15, 'reserved': True},
            'B': {'copies': 15, 'reserved': False},
            'C': {'copies': 1, 'reserved': False}},
 'missing': {'A': {'copies': None, 'reserved': True},
             'B': {'copies': 15, 'reserved': False},
             'C': {'copies': 1, 'reserved': False}},
 'exact': {'A': {'copies': 7, 'reserved': True},
           'B': {'copies': 5, 'reserved': False},
           'C': {'copies': 1, 'reserved': False}},
 'minus_one': {'A': {'copies': 7, 'reserved': True},
               'B': {'copies': 5, 'reserved': False},
               'C': {'copies': 1, 'reserved': False}},
 'negation': {'A': {'copies': 7, 'reserved': False},
              'B': {'copies': 5, 'reserved': False},
              'C': {'copies': 1, 'reserved': False}},
 'unknown': {'A': {'copies': None, 'reserved': True},
             'B': {'copies': 5, 'reserved': False},
             'C': {'copies': 1, 'reserved': False}}}


if __name__ == "__main__":
    if sys.argv[1:] == ["--live"]:
        local.run_cases = run
        local.main()
    elif not sys.argv[1:]:
        run()
    else:
        sys.exit(__doc__)
