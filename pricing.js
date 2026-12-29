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
function summary(ids, items, data, wishlist = false) {
  const title = wishlist ? "Lista życzeń" : "Moja kolekcja";
  const sets = ids.filter(
    (id) => !id.startsWith("fig-") && (!items.has(id) || items.get(id)[4]),
  );
  const heading = `<h3>${title}</h3>`;
  if (!sets.length)
    return `<section class="estimate">${heading}<small>Dodaj zestawy, aby zobaczyć ich ceny.</small><a href="#zestawy">Przeglądaj zestawy →</a></section>`;
  if (!fresh(data))
    return `<section class="estimate">${heading}<small>Brak aktualnych danych ze sklepów.</small></section>`;

  const dates = Object.keys(data.history || {}).sort();
  const previous = dates.at(-2);
  const rows = sets.map((id) => {
    const { shop, market } = quote(id, data);
    const before = data.history?.[previous]?.[id];
    const drop = shop && valid(before) ? Math.max(0, before - shop) : 0;
    const item = items.get(id);
    const label = (item?.[1] || id)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;");
    return {
      id,
      label,
      shop,
      market,
      drop,
      image: item?.[3],
      url: "#produkt?id=" + encodeURIComponent(id),
    };
  });
  const offers = rows.filter((r) => r.shop).sort((a, b) => b.shop - a.shop);
  const missing = rows
    .filter((r) => !r.shop)
    .sort((a, b) => (b.market || 0) - (a.market || 0));
  const drops = offers.filter((r) => r.drop).sort((a, b) => b.drop - a.drop);
  const total = offers.reduce((sum, r) => sum + r.shop, 0);
  const percent = Math.round((100 * offers.length) / rows.length);
  const highlight = wishlist ? drops[0] || offers.at(-1) : offers[0];
  const caption = !wishlist
    ? "Najdroższy zestaw"
    : drops.length
      ? "Największa obniżka od " + dayLabel(previous)
      : "Najtańszy zestaw";
  const feature =
    highlight && offers.length > 1
      ? `<a class="price-feature" href="${highlight.url}">
    ${/^https:\/\/cdn\.rebrickable\.com\/[\w./-]+$/.test(highlight.image) ? `<img alt="" loading="lazy" src="${highlight.image}">` : ""}
    <span><small>${caption}</small><b>${highlight.label}</b></span>
    <b>${money(highlight.shop)}${wishlist && highlight.drop ? `<small>↓ ${money(highlight.drop)}</small>` : ""}</b></a>`
      : "";

  function details(list, title, hint) {
    if (!list.length) return "";
    return `<details><summary>${title} (${list.length})</summary>
      ${hint ? `<small>${hint}</small>` : ""}
      <div class="readings">${list
        .map((r) =>
          line(
            `<a href="${r.url}">${r.label}</a>`,
            (r.shop
              ? money(r.shop)
              : r.market
                ? "Szacunek ≈ " + money(r.market)
                : "Brak wyceny") +
              (r.drop ? `<small>↓ ${money(r.drop)}</small>` : ""),
          ),
        )
        .join("")}</div></details>`;
  }
  return `<section class="estimate">
    ${heading}
    ${
      offers.length
        ? `<div><small>${wishlist ? "Koszt zakupu" : "Koszt odtworzenia kolekcji"} · najniższe oferty</small>
    <strong>${money(total)}</strong></div>
    <div class="price-coverage"><small>W sumie uwzględniono <b>${offers.length} z ${rows.length}</b> zestawów</small>
    <div aria-hidden="true"><i style="width:${percent}%"></i></div></div>`
        : "<p>Brak aktualnych ofert dla tych zestawów.</p>"
    }
    ${feature}
    ${details(offers, "Ceny w sklepach", drops.length ? "Spadki cen od " + dayLabel(previous) + " oznaczono strzałką ↓." : "")}
    ${details(missing, "Bez oferty", missing.some((r) => r.market) ? "Szacunki są orientacyjne i nie wchodzą do sumy." : "")}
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
      summary(saved("kolekcja"), items, data) +
      summary(saved("zyczenia"), items, data, true) +
      `<small>Sumujemy najniższe ceny nowych zestawów bez dostawy i osobnych minifigurek. Cena sprzedaży używanej kolekcji może się różnić.</small>
 ${note(data)}`;
  }
  for (const card of cards) {
    if (!card.isConnected) continue;
    const { shop, market } = quote(card.dataset.set, data);
    if (market)
      card.insertAdjacentHTML(
        "beforeend",
        `<span class="card-price">${shop ? "od " : "Szacunek ≈ "}${money(market)}</span>`,
      );
    else if (fresh(data))
      card.insertAdjacentHTML(
        "beforeend",
        "<small>Brak bieżących ofert</small>",
      );
  }
}
