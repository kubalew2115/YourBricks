"""Build historical PLN conversion factors from ECB daily euro reference rates."""
import csv
import io
import json
import statistics
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

# https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.zip
if __name__ == "__main__":
    samples = defaultdict(lambda: defaultdict(list))
    with zipfile.ZipFile(sys.argv[1]) as archive:
        rows = csv.DictReader(io.StringIO(archive.read("eurofxref-hist.csv").decode()))
        for row in rows:
            if row["PLN"] == "N/A":
                continue
            for code in ("EUR", "USD", "GBP", "CAD"):
                if row.get(code) != "N/A":
                    samples[row["Date"][:4]][code].append(float(row["PLN"]) / float(row.get(code, 1)))
    rates = {year: {k: round(statistics.mean(v), 5) for k, v in data.items()}
             for year, data in sorted(samples.items())}
    Path("annual_rates.json").write_text(json.dumps(rates, indent=2), "utf8")
