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
    assert.doesNotMatch(account.innerHTML, /katalogow/i);
    assert.match(account.innerHTML, /1.299,00/);
  }
  await showPrices(main, items, () => ["fig-1"]);
  assert.match(account.innerHTML, /Dodaj zestawy/);
  await showPrices(main, items, () => ["6285-1"]);
  assert.match(account.innerHTML, /Brak aktualnych ofert/);
  await showPrices(main, items, () => ["42172-1", "75192-1", "6285-1"]);
  assert.match(account.innerHTML, /Najdroższy zestaw/);
  assert.match(account.innerHTML, /2 z 3/);
  console.log("OK");
})();
