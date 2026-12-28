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

