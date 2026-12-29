"""Daily public shop prices in grosze. No user lists are sent to Niutics."""
import http.client
import json
import time
import subprocess
import valuation
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError

SOURCE = "niutics.pl"
FILE = Path("site/prices.json")
PUBLISHED = "https://kubalew2115.github.io/YourBricks/prices.json"
TODAY = datetime.now(timezone.utc).date()


def fetch():
    conn = http.client.HTTPSConnection(SOURCE, timeout=30)
    page = 1
    try:
        while page:
            path = f"/okazje/salony/api/v1/lego?mode=all&sort=set&min_stock=1&limit=100&page={page}"
            for attempt in range(4):
                try:
                    conn.request("GET", path, headers={"User-Agent": "YourBricks/1.0 (github.com/kubalew2115/YourBricks)"})
                    response = conn.getresponse()
                    body = response.read()
                    if response.status == 200:
                        data = json.loads(body, parse_float=Decimal)
                        break
                    if response.status == 429:
                        time.sleep(max(30, int(response.getheader("Retry-After", "60"))))
                    raise OSError(f"Niutics HTTP {response.status}")
                except (OSError, http.client.HTTPException, ValueError) as error:
                    print(page, error, flush=True)
                    conn.close()
                    if attempt == 3:
                        raise
                    time.sleep(2 ** attempt)
            if data["currency"] != "PLN" or data["page"] != page:
                raise ValueError("Unexpected response")
            yield from data["items"]
            if page % 50 == 0:
                print("Page", page, flush=True)
            page = data["next_page"]
            time.sleep(.28)
    finally:
        conn.close()


def aggregate(offers):
    prices = {}
    for offer in offers:
        number = offer["lego_id"]
        if not number.isdigit() or len(number) not in (4, 5):
            continue
        row = prices.setdefault(number + "-1", {})
        for field in ("price", "online_price"):
            price = offer[field]
            if price and price > 0:
                value = round(price * 100)
                row[field] = min(row.get(field, value), value)
    return {k: v for k, v in prices.items() if v}


def save(prices, previous, **metadata):
    if len(prices) < max(100, len(previous.get("prices", {})) // 2):
        raise ValueError("Incomplete price data")
    cutoff = (TODAY - timedelta(days=29)).isoformat()
    history = {date: values for date, values in previous.get("history", {}).items()
               if cutoff <= date < TODAY.isoformat()}
    history[TODAY.isoformat()] = {key: min(values.values()) for key, values in prices.items()}
    snapshot = dict(updated=datetime.now(timezone.utc).isoformat(), prices=prices, history=history, **metadata)
    FILE.write_text(json.dumps(snapshot, separators=(",", ":")), encoding="utf8")
    print("Sets with prices:", len(prices))


def previous_snapshot():
    for attempt in range(3):
        try:
            with urlopen(PUBLISHED, timeout=25) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code == 404:
                return json.loads(FILE.read_text(encoding="utf8")) if FILE.exists() else {}
            if attempt == 2:
                raise
        except (OSError, ValueError):
            if attempt == 2:
                raise
        time.sleep(5)


def refresh(previous, read=valuation.download, niutics=None):
    catalog = json.loads(Path("site/catalog.json").read_text("utf8"))
    sets = {row[0]: row for row in catalog["sets"]}
    listings = valuation.collect(sets, read)
    try:
        fx = valuation.exchange()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        print("::warning::Using previous exchange rates", error)
        fx = previous.get("fx")
    if niutics is None:
        try:
            niutics = aggregate(fetch())
        except (OSError, ValueError, KeyError, http.client.HTTPException) as error:
            print("::warning::Niutics unavailable", error)
            niutics = {}
    offers = {valuation.offer_key(key[:-2], sets): row.copy()
              for key, row in niutics.items() if key in sets}
    for key, (_, _, value) in listings.items():
        if value:
            offers.setdefault(key, {})["zk"] = value
    values = valuation.valuations(sets, offers, listings, fx, catalog["themes"], catalog.get("bundles", {}))
    save(offers, previous, values=values, fx=fx)


if __name__ == "__main__":
    local = json.loads(FILE.read_text(encoding="utf8")) if FILE.exists() else {}
    try:
        published = previous_snapshot()
    except (OSError, ValueError):
        published = {}
    # A legacy deployment can finish later and still lack catalogue valuations.
    previous = max((local, published), key=lambda s: (bool(s.get("values")), s.get("updated", "")))
    if previous:
        FILE.write_text(json.dumps(previous, separators=(",", ":")), encoding="utf8")
    if not previous.get("values") or previous.get("updated", "")[:10] != TODAY.isoformat():
        try:
            refresh(previous)
        except (OSError, ValueError, KeyError, http.client.HTTPException, subprocess.SubprocessError) as error:
            if not previous:
                raise
            print(f"::warning::Keeping previous prices after update failed: {error}")
