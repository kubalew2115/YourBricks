"""Daily public shop prices in grosze. No user lists are sent to Niutics."""
import http.client
import json
import time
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


def save(prices, previous):
    if len(prices) < max(100, len(previous.get("prices", {})) // 2):
        raise ValueError("Incomplete price data")
    cutoff = (TODAY - timedelta(days=29)).isoformat()
    history = {date: values for date, values in previous.get("history", {}).items()
               if cutoff <= date < TODAY.isoformat()}
    history[TODAY.isoformat()] = {key: min(values.values()) for key, values in prices.items()}
    snapshot = dict(updated=datetime.now(timezone.utc).isoformat(), prices=prices, history=history)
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


if __name__ == "__main__":
    previous = previous_snapshot()
    if previous:
        FILE.write_text(json.dumps(previous, separators=(",", ":")), encoding="utf8")
    if previous.get("updated", "")[:10] != TODAY.isoformat():
        try:
            save(aggregate(fetch()), previous)
        except (OSError, ValueError, KeyError, http.client.HTTPException) as error:
            if not previous:
                raise
            print(f"::warning::Keeping previous prices after update failed: {error}")
