"""Check the recorded observations without making any network requests."""
import json
from pathlib import Path
from datetime import datetime, timezone

data = json.loads(Path(__file__).with_name("snapshot.json").read_text(encoding="utf-8"))
arb, base = data["details"]
for key, row in [("defaultFeed", 11), ("expandedFeed", 11), ("expandedFeed", 41)]:
    item = data[key][row - 1]
    detail = arb if row == 11 else base
    assert (item["chainId"], item["id"]) == (detail["chainId"], detail["id"])
    assert item["inProgress"] and "acceptingClaims" not in item
    assert item["deadline"] is None and detail["deadline"] is None
    assert detail["acceptingClaims"] is True
    print(key, row, item["url"], detail["excerpt"])
assert arb["onChainId"] == arb["id"] - 180 == 171
observed = datetime(2026, 12, 28, 6, 16, 30, tzinfo=timezone.utc)
assert datetime.fromisoformat("2026-10-30T21:00+00:00") < observed
assert observed < datetime.fromisoformat("2026-12-28T23:59-08:00")
print("Written cutoffs at observation time: Base late, Arbitrum in time.")
