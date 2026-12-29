"""Polish listings and reference prices. Monetary amounts are in minor units."""
import json
import re
import subprocess
import time
from collections import defaultdict
from math import log2
from pathlib import Path
from statistics import median

BASE = "https://zklockow.pl/"
NBP = "https://api.nbp.pl/api/exchangerates/tables/a/"


def download(url):
    return subprocess.check_output([
        "curl", "-fsSL", "--retry", "2", "--max-time", "35", "-A",
        "YourBricks/1.0 (github.com/kubalew2115/YourBricks)", url
    ]).decode("utf8")


def exchange():
    table = json.loads(download(NBP))[0]
    rates = {r["code"]: r["mid"] for r in table["rates"]}
    return dict(date=table["effectiveDate"], rates={k: rates[k] for k in ("USD", "EUR", "GBP", "CAD")})


def offer_key(number, sets):
    random = number + "-0"
    if random in sets and "Random" in sets[random][1]:
        return random
    return number + "-1"


def listings(html, sets):
    for block in html.split('<div class="Pr">')[1:]:
        block = block.split("</div></div><div class=", 1)[0].split('<div class="BasDat"', 1)[0]
        link = re.match(r'<a class="x1" href="https://zklockow\.pl/([a-z0-9/-]+)" title="LEGO (\d+)"', block)
        year = re.search(r'Rok: <span>(\d{4})', block)
        if not link or not year:
            continue
        key = offer_key(link[2], sets)
        item = sets.get(key)
        if not item or abs(item[4] - int(year[1])) > 1:
            continue
        parts = re.search(r'Elementy: <span>(\d+)', block)
        if parts and item[2] and abs(int(parts[1]) - item[2]) > max(5, item[2] * .15):
            continue
        price_block = block.partition('<span class="p1">')[2]
        text = re.sub("<[^>]+>", " ", price_block.replace("<sup>", "").replace("</sup>", ""))
        text = re.sub(r"\s+", " ", text.replace("&nbsp;", " "))
        retail = re.search(r"(\d+),(\d\d) cena katalogowa", text)
        offer = re.search(r"od (\d+),(\d\d) zł", text)
        def amount(match):
            return int(match[1] + match[2]) if match else 0
        if max(amount(retail), amount(offer)) > 5_000_000:
            raise ValueError(f"Check price for {key}")
        if retail or offer:
            yield key, [amount(retail), link[1], amount(offer)]


def collect(sets, read=download):
    result = {}
    page = 1
    while True:
        html = read(BASE + "lego" + (f"/{page}" if page > 1 else ""))
        bounds = re.search(r'Wyświetlono (\d+) - (\d+) z (\d+)', html)
        if not bounds or int(bounds[1]) != 40 * (page - 1) + 1:
            raise ValueError(f"Unexpected listing page {page}")
        result.update(listings(html, sets))
        if bounds[2] == bounds[3]:
            break
        page += 1
        if read is download:
            time.sleep(1)
    if len(result) < 3000 or sum(bool(r[0]) for r in result.values()) < 1000:
        raise ValueError("Incomplete listings")
    return result


def group_keys(item, themes):
    _, _, parts, _, year, theme = item
    root = theme
    while themes.get(root, [None, None])[1]:
        root = themes[root][1]
    if item[0].endswith("-0") and "Random" in item[1]:
        return [("random", "gear")]
    if root in ("497", "501"):
        return [(theme, "gear"), (root, "family")]
    if not parts:
        return [(theme, "gear")]
    size = round(log2(parts))
    return [(theme, size, year // 5), (theme, size), (theme, "range", size // 3),
            (None, size, year // 5), (None, size), (None, "range", size // 3)]


def valuations(sets, offers, listings_pl, fx, themes, bundles):
    foreign = json.loads(Path("foreign.json").read_text("utf8"))
    manual = json.loads(Path("retail.json").read_text("utf8"))
    def scale(item):
        return 1 if group_keys(item, themes)[0][-1] == "gear" else item[2] ** .78

    def peers(item):
        _, _, parts, _, year, theme = item
        if scale(item) == 1 and group_keys(item, themes)[0][-1] == "gear":
            return [(theme, year // 5), (theme,)]
        size = round(log2(parts))
        return [(theme, year // 5, size), (theme, year // 5, size // 2, "wide"),
                (year, size), (year // 3, size, "era")]

    market_samples = defaultdict(list)
    manual = {offer_key(k[:-2], sets) if k.endswith("-1") else k: v for k, v in manual.items()}
    result, samples, ratios = {}, defaultdict(list), defaultdict(list)
    for key, item in sets.items():
        price, path, _ = listings_pl.get(key, (0, "", 0))
        row = result[key] = {}
        if path:
            row["path"] = path
        if not price and key in manual:
            price, link = manual[key]
            row["retailPath"] = link.removeprefix(BASE)
        if price:
            row["retail"] = price
        elif key in foreign and fx:
            code, cents = foreign[key]
            price = round(cents * fx["rates"][code])
            row["foreign"] = [code, cents, price]
        shop = min(offers.get(key, {}).values(), default=0)
        if shop:
            for group in peers(item):
                market_samples[group].append(shop / scale(item))
        if price:
            for group in group_keys(item, themes):
                samples[group].append(price / scale(item))
            if shop and .2 <= shop / price <= 8:
                for group in ((item[5], item[4]), (item[4],), (item[4] // 5, "era")):
                    ratios[group].append(shop / price)

    comparables = {g: median(v) for g, v in market_samples.items() if len(v) >= 5}
    typical = {g: median(v) for g, v in samples.items() if len(v) >= 5}
    trends = {g: median(v) for g, v in ratios.items() if len(v) >= 8}
    for key, item in sets.items():
        row = result[key]
        ref = row.get("retail") or row.get("foreign", [0])[-1]
        trend = next((trends[g] for g in ((item[5], item[4]), (item[4],), (item[4] // 5, "era"))
                      if g in trends), None)
        if not ref:
            unit = next((typical[g] for g in group_keys(item, themes) if g in typical), None)
            if unit:
                ref = row["estimate"] = max(100, round(unit * scale(item) / 100) * 100)
            elif trend and key in offers:
                ref = row["estimate"] = max(100, round(min(offers[key].values()) / trend / 100) * 100)
        if key not in offers and ref:
            similar = next((comparables[g] for g in peers(item) if g in comparables), None)
            if similar and "estimate" in row:
                row["market"] = max(100, round(similar * scale(item) / 100) * 100)
            elif trend and (group_keys(item, themes)[0][-1] != "gear" or similar):
                row["market"] = max(100, round(ref * trend / 100) * 100)
    for key, children in bundles.items():
        if key not in result or not children:
            continue
        row = result[key]
        if "retail" in row or "foreign" in row:
            continue
        refs, shops = [], []
        for child, qty in children:
            part = result.get(child, {})
            ref = part.get("retail") or part.get("foreign", [0])[-1] or part.get("estimate")
            if not ref:
                break
            refs.append(ref * qty)
            current = min(offers.get(child, {}).values(), default=part.get("market"))
            if current:
                shops.append(current * qty)
        if len(refs) == len(children):
            row.update(estimate=sum(refs), bundle=True)
            row.pop("market", None)
            if len(shops) == len(children) and key not in offers:
                row["market"] = sum(shops)
    return result
