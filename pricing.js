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
  [row?.price, row?.online_price].filter(valid).sort((a, b) => a - b)[0];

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
  const stale = Date.now() - Date.parse(data.updated) > 36 * 3600000;
  return `<small>${stale ? "Dane archiwalne" : "Aktualizacja"} · ${dayLabel(data.updated)} · <a href="https://niutics.pl/okazje/salony/" target="_blank" rel="noopener">Niutics ↗</a></small>`;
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
function detailPrices(id, data) {
  const entry = data?.prices[id],
    value = best(entry),
    [rrp, source] = catalogue[id] || [];
  const retail = rrp
    ? line(
        `<a href="${source}" target="_blank" rel="noopener">Cena katalogowa ↗</a>`,
        money(rrp),
      )
    : line("Cena katalogowa", "Brak danych");
  return `<section class="pricing">
 ${
   value
     ? `<div>Najniższa znana cena<strong>${money(value)}</strong></div>
 ${rrp ? `<small>${difference(value, rrp)}</small>` : ""}
 ${line("Online bez dostawy", money(entry.online_price))}
 ${line("Salony Empiku od", money(entry.price))}`
     : data
       ? "<b>Brak bieżących ofert w Niutics</b>"
       : ""
 }
 ${retail}
 ${historyChart(data?.history, id)}
 ${note(data)}</section>`;
}
export function totals(ids, prices) {
  const result = {
    shop: 0,
    priced: 0,
    retail: 0,
    listed: 0,
    both: 0,
    matchedShop: 0,
    matchedRetail: 0,
  };
  for (const id of ids) {
    const price = best(prices?.[id]),
      rrp = catalogue[id]?.[0];
    if (price) {
      result.shop += price;
      result.priced++;
    }
    if (rrp) {
      result.retail += rrp;
      result.listed++;
    }
    if (price && rrp) {
      result.both++;
      result.matchedShop += price;
      result.matchedRetail += rrp;
    }
  }
  return result;
}
function listDetails(sets, items, data) {
  if (!sets.length) return "";
  const dates = Object.keys(data?.history || {}).sort();
  const before = data?.history?.[dates.at(-2)];
  let drops = 0;
  const rows = sets.map((id) => {
    const current = best(data?.prices?.[id]);
    const drop = current && valid(before?.[id]) ? before[id] - current : 0;
    if (drop > 0) drops++;
    const label = (items.get(id)?.[1] || id)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;");
    return {
      drop,
      html: line(
        `<a href="#produkt?id=${encodeURIComponent(id)}">${label}</a>`,
        money(catalogue[id]?.[0]) +
          (current ? `<small>W sklepie: ${money(current)}</small>` : "") +
          (drop > 0 ? `<small>↓ ${money(drop)}</small>` : ""),
      ),
    };
  });
  return `<details><summary>Ceny katalogowe zestawów${drops ? " · spadki w sklepach: " + drops : ""}</summary>
 ${drops ? `<small>Obniżki względem ${dayLabel(dates.at(-2))}</small>` : ""}
 <div class="readings">${rows
   .sort((a, b) => b.drop - a.drop)
   .map((row) => row.html)
   .join("")}</div></details>`;
}
function summary(ids, items, data, title) {
  const sets = ids.filter(
    (id) => !id.startsWith("fig-") && (!items.has(id) || items.get(id)[4]),
  );
  const t = totals(sets, data?.prices);
  return `<section class="estimate"><h3>${title}</h3>
 <strong>${sets.length ? money(t.retail) : pln.format(0)}</strong>
 <small>Zestawy z ceną katalogową · ${t.listed} z ${sets.length}</small>
 ${sets.length ? line(`Ceny sklepowe · ${t.priced} z ${sets.length}`, money(t.shop)) : ""}
 ${t.both ? `<small>${difference(t.matchedShop, t.matchedRetail)}. Porównano zestawy z obiema cenami (${t.both}).</small>` : ""}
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
      summary(saved("zyczenia"), items, data, "Wartość katalogowa listy życzeń") +
      `<small>Do wartości katalogowej wliczamy tylko zestawy ze znaną ceną katalogową. Pomijamy osobne minifigurki. Ceny sklepowe służą do porównania.</small>
 ${note(data)}<small>Ceny katalogowe · <a href="https://zklockow.pl/lego" target="_blank" rel="noopener">zklocków.pl ↗</a></small>`;
  }
  for (const card of cards) {
    if (!card.isConnected) continue;
    const price = best(data?.prices[card.dataset.set]);
    if (price && Date.now() - Date.parse(data.updated) <= 36 * 3600000)
      card.insertAdjacentHTML(
        "beforeend",
        `<span class="card-price">od ${money(price)}</span>`,
      );
  }
}
