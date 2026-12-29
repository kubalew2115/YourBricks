import rates from "./annual_rates.json";

const fmt = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
  useGrouping: "always",
});
const amount = (value) => fmt.format(value / 100);
const sum = (rows, field) => rows.reduce((acc, r) => acc + r[field], 0);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const median = (values) => {
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length
    ? Math.round((sorted[mid] + sorted[(sorted.length - 1) >> 1]) / 2)
    : 0;
};

// Only use known catalogue prices to impute entries without a usable reference.
function fallback(items, data) {
  const groups = new Map(),
    all = [],
    unknownSize = [];
  for (const [id, item] of items) {
    const row = data.values?.[id];
    const value = row?.retail || row?.foreign?.[2];
    if (!value || !item[4]) continue;
    all.push(value);
    if (!item[2]) unknownSize.push(value);
    if (!groups.has(item[5])) groups.set(item[5], []);
    groups.get(item[5]).push(value);
  }
  const general = median(unknownSize.length >= 5 ? unknownSize : all);
  return (item) => {
    const peers = groups.get(item?.[5]);
    return peers?.length >= 5 ? median(peers) : general;
  };
}

export function portfolioRows(sets, items, data, quote) {
  let impute;
  return sets.map((id) => {
    const item = items.get(id);
    const { row, ref, shop, market, retail } = quote(id, data);
    const rate = rates[item?.[4]]?.[row.foreign?.[0]];
    const foreign = row.foreign && rate ? Math.round(row.foreign[1] * rate) : 0;
    const base = ref || market || (impute ??= fallback(items, data))(item);
    const original = retail || foreign || base;
    return {
      id,
      label: esc(item?.[1] || id),
      url: "#produkt?id=" + encodeURIComponent(id),
      original,
      current: market || base,
      shop,
      market,
      origin: retail
        ? "Katalog PL"
        : foreign
          ? "Katalog · EBC " + item[4]
          : row.foreign
            ? "Katalog · kurs bieżący"
            : ref
              ? "Model"
              : market
                ? "Cena obecna"
                : "Mediana zastępcza",
      source: shop
        ? "Oferta"
        : market
          ? "Model"
          : ref
            ? "Przybliżenie z katalogu"
            : "Mediana zastępcza",
    };
  });
}
export function resale(rows, sealed, percent) {
  let used = 0,
    mixed = 0,
    closed = 0;
  for (const row of rows) {
    const price = Math.round((row.current * percent) / 100);
    used += price;
    if (sealed.has(row.id)) {
      mixed += row.current;
      closed++;
    } else mixed += price;
  }
  return { used, mixed, closed };
}
export function collectionPanel(rows, owner) {
  const key = "yourbricks.valuation." + owner;
  let prefs;
  try {
    prefs = JSON.parse(localStorage.getItem(key));
  } catch {}
  const sealed = new Set(Array.isArray(prefs?.sealed) ? prefs.sealed : []);
  let percent =
    Number.isInteger(prefs?.percent) &&
    prefs.percent >= 5 &&
    prefs.percent <= 100
      ? prefs.percent
      : 29;
  const original = sum(rows, "original"),
    current = sum(rows, "current");
  const offers = rows.filter((r) => r.shop).length;
  const proxies = rows.filter((r) => !r.market).length;
  const known = rows.filter((r) => r.origin.startsWith("Katalog")).length;
  const scale = Math.max(original, current);
  const bar = (title, value, cls) =>
    `<div class="comparison ${cls}"><span>${title}</span><b>${amount(value)}</b><div><i style="width:${(100 * value) / scale}%"></i></div></div>`;
  const sorted = rows.slice().sort((a, b) => b.current - a.current);
  const initial = resale(rows, sealed, percent);
  const description = (closed) =>
    `Zaplombowane · ${closed} &nbsp; / &nbsp; Używane · ${rows.length - closed}`;
  const delta = Math.round((current / original - 1) * 100);
  const html = `<section class="estimate portfolio">
    <div class="portfolio-title"><h3>Moja kolekcja</h3><span>${rows.length} z ${rows.length} zestawów</span></div>
    <div><small>Szacowana wartość sprzedaży</small><strong data-sale>≈ ${amount(initial.mixed)}</strong>
    <small data-split>${description(initial.closed)}</small></div>
    <div class="comparisons">
      ${bar("Katalog w roku premiery · szacunek", original, "launch")}
      ${bar("Dziś · wszystkie nowe", current, "sealed")}
      ${bar("Dziś · wszystkie używane", initial.used, "used")}
      <small>${delta ? `Nowe zestawy kosztują dziś o ${Math.abs(delta)}% ${delta > 0 ? "więcej" : "mniej"} niż według wyceny katalogowej.` : "Koszt nowych zestawów jest zbliżony do wyceny katalogowej."} Oferty · ${offers} z ${rows.length}. Szacunki · ${rows.length - offers}.</small>
    </div>
    <label class="resale-rate">Cena używanego względem nowego <output>${percent}%</output>
      <input type="range" min="5" max="100" step="1" value="${percent}" aria-label="Procent ceny nowego zestawu dla używanych">
    </label>
    <small>Domyślnie 29% według <a href="https://brickstats.com/guides/lego-set-value" target="_blank" rel="noopener">BrickStats ↗</a>. Dopasuj suwak do stanu zestawów. To symulacja bez prowizji i dostawy.</small>
    <details><summary>Stan i wycena zestawów (${rows.length})</summary>
      <small>Zaznacz fabrycznie zamknięte zestawy. Ustawienia zapisują się w tej przeglądarce.</small>
      <div class="condition-list">${sorted
        .map(
          (r, i) => `<div class="condition-row">
        <a href="${r.url}">${r.label}</a><b data-item="${i}">${amount(sealed.has(r.id) ? r.current : Math.round((r.current * percent) / 100))}</b>
        <small>${r.origin} · ${amount(r.original)}<br>Nowy · ${amount(r.current)} (${r.source})</small>
        <label><input type="checkbox" data-index="${i}" ${sealed.has(r.id) ? "checked" : ""}>Zaplombowany</label></div>`,
        )
        .join("")}</div>
    </details>
    <details><summary>Skąd pochodzą kwoty?</summary>
      <small>Katalog · ceny źródłowe dla ${known} z ${rows.length} zestawów. Używamy polskiego katalogu lub ceny zagranicznej przeliczonej średnim kursem EBC z roku wydania, a gdy go brakuje, bieżącym kursem NBP. To przybliżenie ceny premierowej. Resztę szacujemy.</small>
      <small>Nowe · oferty dla ${offers} z ${rows.length} zestawów, model rynku dla ${rows.length - offers - proxies}, wartość zastępcza dla ${proxies}. Przy braku danych rynkowych przyjmujemy wartość katalogową lub medianę kategorii, a w ostateczności medianę produktów bez liczby elementów.</small>
      <small>Używane · jeden udział ceny nowego zestawu dla całej kolekcji. Punkt wyjścia to mediana dla 8 459 zestawów z ceną nowego powyżej 20 USD. Nie znamy cen transakcji Twoich egzemplarzy. Sprzedaż całej kolekcji naraz może dać inną kwotę.</small>
    </details>
  </section>`;
  function bind(root) {
    if (!root) return;
    const find = (s) => root.querySelector(s);
    root.oninput = (event) => {
      const input = event.target;
      if (input.type === "range") percent = Number(input.value);
      else if (input.type === "checkbox") {
        const id = sorted[input.dataset.index].id;
        if (input.checked) sealed.add(id);
        else sealed.delete(id);
      } else return;
      const next = resale(rows, sealed, percent);
      find("[data-sale]").textContent = "≈ " + amount(next.mixed);
      find("[data-split]").innerHTML = description(next.closed);
      find("output").textContent = percent + "%";
      find(".used b").textContent = amount(next.used);
      find(".used i").style.width = (100 * next.used) / scale + "%";
      for (const el of root.querySelectorAll("[data-item]")) {
        const row = sorted[el.dataset.item];
        el.textContent = amount(
          sealed.has(row.id)
            ? row.current
            : Math.round((row.current * percent) / 100),
        );
      }
      try {
        localStorage.setItem(
          key,
          JSON.stringify({ sealed: [...sealed], percent }),
        );
      } catch {
        find("details small").textContent =
          "Nie udało się zapisać ustawień w przeglądarce.";
      }
    };
  }
  return { html, bind };
}
