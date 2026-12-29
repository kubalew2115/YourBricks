import catalogue from "./retail.json";

const pln = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
  useGrouping: "always",
});
const money = (amount) =>
  amount > 0 ? pln.format(amount / 100) : "Brak danych";
const dayLabel = (day) =>
  new Date(day).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" });
const valid = (amount) => Number.isSafeInteger(amount) && amount > 0;
const best = (row) =>
  [row?.price, row?.online_price, row?.zk]
    .filter(valid)
    .sort((a, b) => a - b)[0];

let request,
  lastFetch = 0;
function snapshot() {
  if (!request || Date.now() - lastFetch > 3600000) {
    lastFetch = Date.now();
    request = fetch("prices.json", { cache: "no-cache" })
      .then(async (response) => {
        if (!response.ok) throw Error("prices.json");
        const data = await response.json();
        if (!Number.isFinite(Date.parse(data.updated)) || !data.prices)
          throw Error("prices.json");
        return data;
      })
      .catch(() => {
        request = null;
        return null;
      });
  }
  return request;
}
function note(data) {
  if (!data)
    return "<small>Nie udało się pobrać cen. Spróbuj ponownie później.</small>";
  const stale = !fresh(data);
  return `<small>${stale ? "Dane archiwalne" : "Aktualizacja"} · ${dayLabel(data.updated)} · <a href="https://zklockow.pl/lego" target="_blank" rel="noopener">zklocków.pl ↗</a> · <a href="https://niutics.pl/okazje/salony/" target="_blank" rel="noopener">Niutics ↗</a></small>`;
}
function difference(value, reference) {
  const delta = value - reference;
  const percent = ((Math.abs(delta) * 100) / reference).toLocaleString(
    "pl-PL",
    { maximumFractionDigits: 1 },
  );
  return delta === 0
    ? "Bez różnicy"
    : `${money(Math.abs(delta))} (${percent}%) ${delta < 0 ? "poniżej" : "powyżej"} ceny katalogowej`;
}
function historyChart(history, id) {
  const series = Object.entries(history || {})
    .filter(
      ([date, values]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && valid(values[id]),
    )
    .map(([date, values]) => [date, values[id]])
    .sort();
  if (!series.length) return "";
  if (series.length === 1)
    return "<small>Historia cen · pierwszy pomiar. Wykres pojawi się po kolejnym odczycie.</small>";
  const values = series.map((x) => x[1]),
    min = Math.min(...values),
    max = Math.max(...values);
  const start = Date.parse(series[0][0]),
    end = Date.parse(series.at(-1)[0]);
  const points = series.map(([date, value]) => [
    5 + (310 * (Date.parse(date) - start)) / (end - start),
    min === max ? 40 : 72 - (62 * (value - min)) / (max - min),
  ]);
  return `<details><summary>Historia cen · ${series.length} ${[2, 3, 4].includes(series.length % 10) && ![12, 13, 14].includes(series.length) ? "pomiary" : "pomiarów"}</summary>
 <svg class="trend" viewBox="0 0 320 84" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.5" points="${points.join(" ")}"/>
 ${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`).join("")}</svg>
 <div class="readings">${series
   .reverse()
   .map(([date, value]) => line(dayLabel(date), money(value)))
   .join("")}</div></details>`;
}
function line(label, amount) {
  return `<div class="price-line"><span>${label}</span><b>${amount}</b></div>`;
}
const fresh = (data) =>
  data && Date.now() - Date.parse(data.updated) <= 36 * 3600000;
function quote(id, data) {
  const row = data?.values?.[id] || {};
  const retail = row.retail || (!data?.values && catalogue[id]?.[0]);
  const ref = retail || row.foreign?.[2] || row.estimate;
  const shop = fresh(data) && best(data.prices[id]);
  return {
    row,
    retail,
    ref,
    shop,
    market: shop || (fresh(data) && row.market),
  };
}
function zkLink(path, label) {
  return /^[a-z0-9/-]+$/.test(path || "")
    ? `<a href="https://zklockow.pl/${path}" target="_blank" rel="noopener">${label} ↗</a>`
    : label;
}
function detailPrices(id, data) {
  const { row, retail, ref, shop, market } = quote(id, data);
  const entry = data?.prices[id];
  const lines = [];
  if (market) {
    lines.push(
      `<div>${shop ? "Najniższa znana oferta" : "Szacowana cena rynkowa"}<strong>${money(market)}</strong></div>`,
    );
    if (shop && retail)
      lines.push(`<small>${difference(shop, retail)}</small>`);
    if (!shop)
      lines.push(
        "<small>Brak bieżącej oferty. Szacunek dla nowego zestawu może odbiegać od ceny sprzedaży.</small>",
      );
  } else {
    lines.push("<b>Brak aktualnej oferty</b>");
  }
  if (entry) {
    if (!fresh(data))
      lines.push(
        line("Ostatnia oferta · " + dayLabel(data.updated), money(best(entry))),
      );
    else {
      if (entry.zk)
        lines.push(line(zkLink(row.path, "zklocków.pl"), money(entry.zk)));
      if (entry.online_price)
        lines.push(line("Online · Niutics", money(entry.online_price)));
      if (entry.price) lines.push(line("Salony Empiku", money(entry.price)));
    }
  }
  if (retail) {
    lines.push(
      line(
        zkLink(row.retailPath || row.path, "Cena katalogowa PL"),
        money(retail),
      ),
    );
  } else if (row.foreign) {
    const [code, cents] = row.foreign;
    const original = (cents / 100).toLocaleString("pl-PL", {
      style: "currency",
      currency: code,
    });
    lines.push(
      line(
        `<a href="https://brickset.com/sets/${encodeURIComponent(id)}" target="_blank" rel="noopener">Katalog Brickset ↗</a> · ${original}`,
        "≈ " + money(ref),
      ),
    );
    lines.push(
      `<small>Przeliczono po kursie NBP z ${dayLabel(data.fx.date)}. Brak polskiej ceny katalogowej.</small>`,
    );
  } else if (ref) {
    lines.push(line("Szacunek katalogowy", "≈ " + money(ref)));
  } else {
    lines.push(line("Cena katalogowa", "Brak danych"));
  }
  if (row.bundle)
    lines.push("<small>Szacunek z sumy cen składników zestawu.</small>");
  else if (row.estimate || row.market) {
    lines.push(
      "<details><summary>Jak wyliczamy szacunki?</summary><small>Wartość katalogową szacujemy na podstawie median cen podobnych produktów lub dostępnej oferty. Cenę rynkową wyliczamy z ofert podobnych produktów lub typowej relacji ofert do cen katalogowych w podobnych rocznikach. Gdy obie kwoty są szacowane, wynik jest szczególnie niepewny. Rzadkość i stan egzemplarza mogą znacząco zmienić cenę.</small></details>",
    );
  }
  return `<section class="pricing">${lines.join("")}${historyChart(data?.history, id)}${note(data)}</section>`;
}
export function totals(ids, data) {
  const result = {
    shop: 0,
    priced: 0,
    retail: 0,
    listed: 0,
    ref: 0,
    refs: 0,
    market: 0,
    markets: 0,
  };
  for (const id of ids) {
    const q = quote(id, data);
    for (const [field, count] of [
      ["shop", "priced"],
      ["retail", "listed"],
      ["ref", "refs"],
      ["market", "markets"],
    ]) {
      if (valid(q[field])) {
        result[field] += q[field];
        result[count]++;
      }
    }
  }
  return result;
}
function listDetails(sets, items, data) {
  if (!sets.length) return "";
  const dates = Object.keys(data?.history || {}).sort();
  const before = data?.history?.[dates.at(-2)];
  const rows = sets.map((id) => {
    const { row, retail, ref, shop, market } = quote(id, data);
    const drop = shop && valid(before?.[id]) ? before[id] - shop : 0;
    const label = (items.get(id)?.[1] || id)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;");
    const prefix =
      retail || !ref ? "" : row.foreign ? "Przeliczono ≈ " : "Szacunek ≈ ";
    return {
      drop,
      html: line(
        `<a href="#produkt?id=${encodeURIComponent(id)}">${label}</a>`,
        prefix +
          money(ref) +
          (market
            ? `<small>${shop ? "Oferta" : "Rynek ≈"} ${money(market)}</small>`
            : "") +
          (drop > 0 ? `<small>↓ ${money(drop)}</small>` : ""),
      ),
    };
  });
  const drops = rows.filter((r) => r.drop > 0).length;
  return `<details><summary>Ceny zestawów${drops ? " · spadki w sklepach: " + drops : ""}</summary>
 ${drops ? `<small>Obniżki względem ${dayLabel(dates.at(-2))}</small>` : ""}
 <div class="readings">${rows
   .sort((a, b) => b.drop - a.drop)
   .map((r) => r.html)
   .join("")}</div></details>`;
}
function summary(ids, items, data, title) {
  const sets = ids.filter(
    (id) => !id.startsWith("fig-") && (!items.has(id) || items.get(id)[4]),
  );
  const t = totals(sets, data);
  const matched = totals(sets.filter(id => {
    const { retail, shop } = quote(id, data);
    return retail && shop;
  }), data);
  return `<section class="estimate"><h3>${title}</h3>
 <strong>${t.listed ? money(t.retail) : t.refs ? "≈ " + money(t.ref) : sets.length ? "Brak danych" : pln.format(0)}</strong>
 <small>${!t.listed && t.refs ? `Katalog z przeliczeniami i szacunkami · ${t.refs} z ${sets.length}` : `Polskie ceny katalogowe · ${t.listed} z ${sets.length}`}</small>
 ${t.listed && t.refs > t.listed ? line(`Katalog z przeliczeniami i szacunkami · ${t.refs} z ${sets.length}`, "≈ " + money(t.ref)) : ""}
 ${sets.length ? line(`Oferty sklepowe · ${t.priced} z ${sets.length}`, money(t.shop)) : ""}
 ${t.markets > t.priced ? line(`Rynek z szacunkami · ${t.markets} z ${sets.length}`, "≈ " + money(t.market)) : ""}
 ${matched.listed ? `<small>${difference(matched.shop, matched.retail)}. Porównano zestawy z polską ceną katalogową i ofertą (${matched.listed}).</small>` : ""}
 ${listDetails(sets, items, data)}
 </section>`;
}
export async function showPrices(main, items, saved) {
  const panel = main.querySelector("#product-price");
  const account = main.querySelector("#account-prices");
  const cards = [...main.querySelectorAll(".card[data-set]")];
  if (!account && !panel && !cards.length) return;
  const data = await snapshot();
  if (panel?.isConnected)
    panel.innerHTML = detailPrices(panel.dataset.set, data);
  if (account?.isConnected) {
    account.innerHTML =
      summary(saved("kolekcja"), items, data, "Wartość katalogowa kolekcji") +
      summary(
        saved("zyczenia"),
        items,
        data,
        "Wartość katalogowa listy życzeń",
      ) +
      `<small>Kwoty z ≈ zawierają przeliczenia lub szacunki. Każda suma obejmuje tylko wskazaną liczbę zestawów. Pomijamy osobne minifigurki i koszty dostawy.</small>
 ${note(data)}`;
  }
  for (const card of cards) {
    if (!card.isConnected) continue;
    const { retail, ref, shop, market, row } = quote(card.dataset.set, data);
    const labels = [];
    if (market)
      labels.push(
        `<span class="card-price">${shop ? "od " : "Szacunek ≈ "}${money(market)}</span>`,
      );
    if (ref)
      labels.push(
        `<small>${retail ? "Katalog PL" : row.foreign ? "Katalog " + row.foreign[0] + " ≈" : "Szac. katalog ≈"} ${money(ref)}</small>`,
      );
    card.insertAdjacentHTML("beforeend", labels.join(""));
  }
}
