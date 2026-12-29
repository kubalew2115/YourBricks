"""Evaluate estimates against every fifth observed offer without using its price."""
import json
from pathlib import Path
from statistics import median

from valuation import valuations

catalog = json.loads(Path("site/catalog.json").read_text("utf8"))
data = json.loads(Path("site/prices.json").read_text("utf8"))
sets = {s[0]: s for s in catalog["sets"]}
offers = data["prices"]
hidden = {k: min(row.values()) for k, row in sorted(offers.items())[::5]}
references = {k: (v["retail"], "", 0) for k, v in data["values"].items() if "retail" in v}
values = valuations(sets, {k: r for k, r in offers.items() if k not in hidden},
                    references, data["fx"], catalog["themes"], catalog["bundles"])
for group in ("retail", "foreign", "estimate"):
    errors = [abs(values[k]["market"] / amount - 1) for k, amount in hidden.items()
              if group in values[k] and "market" in values[k]]
    if errors:
        print(f"{group}: {len(errors)} predictions, median absolute percentage error {median(errors):.1%}")
