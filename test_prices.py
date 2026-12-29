import json
import tempfile
import unittest
from datetime import timedelta
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

import prices


class PriceTests(unittest.TestCase):
    def test_multiple_stores_and_missing_prices(self):
        rows = [
            dict(lego_id="42172", price=Decimal("1949.99"), online_price=1299),
            dict(lego_id="42172", price=1780, online_price=None),
            dict(lego_id="10328", price=Decimal("249.99"), online_price=0),
        ]
        self.assertEqual(prices.aggregate(rows), {
            "42172-1": {"price": 178000, "online_price": 129900},
            "10328-1": {"price": 24999},
        })

    def test_rolling_window_and_no_duplicate_days(self):
        today = prices.TODAY
        last = (today - timedelta(days=1)).isoformat()
        old = (today - timedelta(days=30)).isoformat()
        values = {f"{i}-1": {"price": 2000, "online_price": 1800} for i in range(1000, 1100)}
        previous = {"history": {last: {"1000-1": 2100}, old: {}, today.isoformat(): {}}}
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "prices.json"
            with patch.object(prices, "FILE", path):
                prices.save(values, previous)
                snapshot = json.loads(path.read_text())
                self.assertEqual(set(snapshot["history"]), {last, today.isoformat()})
                self.assertEqual(snapshot["history"][today.isoformat()]["1000-1"], 1800)
                with self.assertRaises(ValueError):
                    prices.save({}, snapshot)
                self.assertEqual(json.loads(path.read_text()), snapshot)


class ValuationTests(unittest.TestCase):
    def test_listing_separates_parts_catalog_and_history(self):
        import valuation
        sets = {"12345-1": ["12345-1", "A", 904, "", 2023, "1"]}
        header = ('<div class="Pr"><a class="x1" href="https://zklockow.pl/lego-12345" title="LEGO 12345">'
                  'Rok: <span>2023</span> Elementy: <span>904</span><span class="p1">')
        retail = '<span>399,<sup>99</sup> cena katalogowa</span>'
        current = '<span>od <span>250,<sup>20</sup></span> zł</span><span>190,<sup>00</sup> najniższa cena</span>'
        for html, expected in [(header + retail, 0), (header + current + retail, 25020)]:
            self.assertEqual(dict(valuation.listings(html, sets))["12345-1"], [39999, "lego-12345", expected])
        self.assertFalse(dict(valuation.listings(header.replace("2023", "1998") + retail, sets)))

    def test_random_pack_and_bundle(self):
        import valuation
        sets = {"xyz-0": ["xyz-0", "Random Box", 0, "", 2024, "1"],
                "box": ["box", "Box", 0, "", 2024, "1"]}
        self.assertEqual(valuation.offer_key("xyz", sets), "xyz-0")
        rows = valuation.valuations(sets, {"xyz-0": {"zk": 1200}},
                                    {"xyz-0": [1500, "test", 1200]}, None, {}, {"box": [["xyz-0", 6]]})
        self.assertEqual(rows["box"], {"estimate": 9000, "bundle": True, "market": 7200})

    def test_no_guess_without_comparables(self):
        import valuation
        sets = {"unknown": ["unknown", "Unknown", 0, "", 1990, "1"]}
        self.assertEqual(valuation.valuations(sets, {}, {}, None, {}, {}), {"unknown": {}})
