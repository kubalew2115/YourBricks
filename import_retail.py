"""Import a CSV export of jbryer/brickset data/legosets.rda."""
import csv
import json
import sys
from pathlib import Path
from decimal import Decimal


def import_retail(rows, sets):
    result = {}
    for row in rows:
        key = row["number"] + "-" + row["numberVariant"]
        item = sets.get(key)
        if not item or item[4] != int(row["year"]):
            continue
        parts = int(row["pieces"] or 0)
        if parts and item[2] and abs(parts - item[2]) > max(3, parts * .1):
            continue
        for country, code in (("DE", "EUR"), ("UK", "GBP"), ("US", "USD"), ("CA", "CAD")):
            amount = Decimal(row[country + "_retailPrice"] or 0)
            if amount > 0:
                result[key] = [code, round(amount * 100)]
                break
    return result


if __name__ == "__main__":
    sets = json.loads(Path("site/catalog.json").read_text("utf8"))["sets"]
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as source:
        prices = import_retail(csv.DictReader(source), {s[0]: s for s in sets})
    print(len(prices))
    Path("foreign.json").write_text(json.dumps(prices, sort_keys=True, separators=(",", ":")), "utf8")
