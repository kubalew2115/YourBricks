const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const data = require("./site/prices.json");
const { sets } = require("./site/catalog.json");
const code = esbuild.buildSync({
  entryPoints: ["pricing.js"],
  bundle: true,
  write: false,
  format: "cjs",
}).outputFiles[0].text;
const api = {};
new Function("module", code)(api);
const { totals, showPrices } = api.exports;
data.updated = new Date().toISOString();
global.fetch = async () => ({ ok: true, json: async () => data });
const ids = sets.map((s) => s[0]);
const t = totals(ids, data);
console.log(t);
assert.equal(t.priced, Object.keys(data.prices).length);
assert.equal(
  t.markets,
  t.priced + Object.values(data.values).filter((v) => v.market).length,
);
assert.equal(totals(ids, { ...data, updated: "2020-01-01" }).markets, 0);
for (const [id, , parts] of sets) {
  const v = data.values[id];
  if (parts) assert.ok(v.retail || v.foreign || v.estimate, id);
  if (data.prices[id])
    assert.equal(
      data.history[Object.keys(data.history).sort().at(-1)][id],
      Math.min(...Object.values(data.prices[id])),
    );
}
const items = new Map(sets.map((s) => [s[0], s]));
const sample = ["42172-1", "10179-1", "6285-1"];
const account = { isConnected: true };
const panel = { isConnected: true, dataset: {} };
const main = {
  querySelector: (s) => (s === "#account-prices" ? account : panel),
  querySelectorAll: () =>
    sample.map((set) => ({
      dataset: { set },
      isConnected: true,
      insertAdjacentHTML: (_, html) =>
        assert.match(html, /zł|Brak bieżących ofert/),
    })),
};
(async () => {
  for (const id of sample) {
    panel.dataset.set = id;
    await showPrices(main, items, () => sample);
    assert.doesNotMatch(account.innerHTML + panel.innerHTML, /undefined|NaN/);
    assert.match(panel.innerHTML, /zł/);
    assert.match(account.innerHTML, /1 z 3/);
    assert.match(account.innerHTML, /Bez oferty \(2\)/);
    assert.match(account.innerHTML, /Katalog w roku premiery/);
    assert.match(account.innerHTML, /1.299,00/);
  }
  await showPrices(main, items, () => ["fig-1"]);
  assert.match(account.innerHTML, /Dodaj zestawy/);
  await showPrices(main, items, () => ["6285-1"]);
  assert.match(account.innerHTML, /1 z 1 zestawów/);
  await showPrices(main, items, () => ["42172-1", "75192-1", "6285-1"]);
  assert.match(account.innerHTML, /Szacowana wartość sprzedaży/);
  assert.match(account.innerHTML, /2 z 3/);
  console.log("OK");
})();

const portfolioApi = {};
new Function(
  "module",
  esbuild.buildSync({
    entryPoints: ["portfolio.js"],
    bundle: true,
    write: false,
    format: "cjs",
  }).outputFiles[0].text,
)(portfolioApi);
const { resale, portfolioRows, collectionPanel } = portfolioApi.exports;
const all = portfolioRows(ids, items, data, (id, d) => {
  const row = d.values[id],
    shop = d.prices[id] && Math.min(...Object.values(d.prices[id]));
  return {
    row,
    ref: row.retail || row.foreign?.[2] || row.estimate,
    shop,
    market: shop || row.market,
    retail: row.retail,
  };
});
assert.equal(all.length, sets.length);
assert.ok(all.every((r) => r.current > 0 && r.original > 0));
const sampleRows = [
  { id: "A", origin: "Model", current: 20000, original: 10000 },
  { id: "B", origin: "Model", current: 10000, original: 5000 },
];
assert.deepEqual(resale(sampleRows, new Set(["B"]), 50), {
  used: 15000,
  mixed: 20000,
  closed: 1,
});
const fields = {};
const root = {
  querySelector: (s) => (fields[s] ??= { style: {} }),
  querySelectorAll: () => [],
};
const storage = new Map();
global.localStorage = {
  getItem: (k) => storage.get(k),
  setItem: (k, v) => storage.set(k, v),
};
collectionPanel(sampleRows, "A").bind(root);
root.oninput({ target: { type: "range", value: "50" } });
assert.match(fields["[data-sale]"].textContent, /150/);
root.oninput({
  target: { type: "checkbox", dataset: { index: 1 }, checked: true },
});
assert.match(fields["[data-sale]"].textContent, /200/);
assert.match(collectionPanel(sampleRows, "A").html, /value="50"/);
assert.match(collectionPanel(sampleRows, "B").html, /value="29"/);
console.log("Full coverage, condition and slider OK");
