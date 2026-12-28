const main = document.querySelector("main");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const encode = encodeURIComponent;
const titles = {
  zestawy: "Zestawy",
  figurki: "Minifigurki",
  serie: "Kategorie",
  kolekcja: "Twoja kolekcja",
  zyczenia: "Lista życzeń",
  udostepnione: "Udostępniona kolekcja",
};
const saved = (type) =>
  JSON.parse(localStorage.getItem("yourbricks." + type) || "[]");
let db,
  items,
  apiKey = "";
const picture = (url, name) =>
  '<img loading="lazy" src="' +
  esc(url || "img/error.png") +
  '" alt="' +
  esc(name) +
  '">';
document.addEventListener(
  "error",
  (e) => {
    if (
      e.target instanceof HTMLImageElement &&
      !e.target.src.endsWith("/img/error.png")
    )
      e.target.src = "img/error.png";
  },
  true,
);
function card([id, name, count, img, year], qty) {
  return (
    '<a class="card" href="#produkt?id=' +
    encode(id) +
    '">' +
    picture(img, name) +
    "<small>" +
    esc(id) +
    (year ? " · " + year : "") +
    "</small><b>" +
    esc(name) +
    "</b><small>" +
    count +
    " el." +
    (qty ? " · " + qty + " szt." : "") +
    "</small></a>"
  );
}
const grid = (rows) =>
  '<div class="grid">' + rows.map((r) => card(r)).join("") + "</div>";
function search(q = "", placeholder = "Nazwa lub numer zestawu") {
  return (
    '<form><input type="search" aria-label="Szukaj" placeholder="' +
    placeholder +
    '" value="' +
    esc(q) +
    '"><button>Szukaj</button></form>'
  );
}
function themeName(id) {
  let names = [];
  while (db.themes[id] && names.length < 10) {
    const [name, parent] = db.themes[id];
    names.unshift(name);
    id = parent;
  }
  return esc(names.join(" › "));
}
function detail(row) {
  if (!row) return "<h1>Nie znaleziono produktu</h1>";
  const [id, name, count, img, year, theme] = row;
  let html =
    "<article>" +
    picture(img, name) +
    "<div><p>" +
    esc(id) +
    "</p><h1>" +
    esc(name) +
    "</h1><p>Liczba elementów: " +
    count +
    "</p>";
  if (year)
    html +=
      '<p>Seria: <a href="#zestawy?theme=' +
      theme +
      '">' +
      themeName(theme) +
      "</a></p><p>Rok wydania: " +
      year +
      '</p><a href="https://www.lego.com/pl-pl/service/buildinginstructions/' +
      encode(id.split("-")[0]) +
      '">Instrukcja montażu ↗</a>';
  html +=
    '<div class="bar">' +
    ["kolekcja", "zyczenia"].map((type) => listButton(type, id)).join("") +
    "</div></div></article>";
  if (year) {
    const figs = db.contents[id] || [];
    if (figs.length)
      html +=
        '<h2>Minifigurki w zestawie</h2><div class="grid">' +
        figs
          .filter(([key]) => items.has(key))
          .map(([key, n]) => card(items.get(key), n))
          .join("") +
        "</div>";
    html +=
      '<h2>Części zestawu</h2><p>Podgląd przez API wymaga własnego klucza z <a href="https://rebrickable.com/users/" target="_blank" rel="noopener">Rebrickable ↗</a>. Klucz pozostaje w pamięci karty do odświeżenia strony i trafia tylko do Rebrickable.</p><button id="parts">Pobierz części</button><div class="parts" aria-live="polite"></div>';
  } else {
    const sets = Object.entries(db.contents)
      .filter(([, figs]) => figs.some(([key]) => id === key))
      .map(([key]) => items.get(key))
      .filter(Boolean);
    html += "<h2>Zestawy z tą figurką (" + sets.length + ")</h2>" + grid(sets);
  }
  return html;
}
function listButton(type, id) {
  const active = saved(type).includes(id);
  return (
    '<button data-type="' +
    type +
    '" class="' +
    (active ? "chosen" : "") +
    '">' +
    (active ? "✓ Usuń z " : "+ Dodaj do ") +
    (type === "kolekcja" ? "kolekcji" : "listy życzeń") +
    "</button>"
  );
}
async function parts(id, page = 1) {
  const button = document.querySelector("#parts"),
    box = document.querySelector(".parts");
  if (!apiKey)
    apiKey = prompt("Wpisz swój klucz API Rebrickable")?.trim() || "";
  if (!apiKey) return;
  button.disabled = true;
  box.textContent = "Pobieranie…";
  try {
    const res = await fetch(
      "https://rebrickable.com/api/v3/lego/sets/" +
        encode(id) +
        "/parts/?page_size=100&page=" +
        page,
      { headers: { Authorization: "key " + apiKey }, redirect: "error" },
    );
    if (!res.ok) {
      if ([401, 403].includes(res.status)) apiKey = "";
      throw Error(
        res.status === 429
          ? "Limit zapytań. Spróbuj za chwilę."
          : "Błąd API " + res.status + ". Sprawdź klucz i spróbuj ponownie.",
      );
    }
    const data = await res.json();
    box.innerHTML =
      '<div class="grid">' +
      data.results
        .map(
          (r) =>
            '<div class="card">' +
            picture(r.part.part_img_url, r.part.name) +
            "<b>" +
            esc(r.part.name) +
            "</b>" +
            esc(r.color.name) +
            " · " +
            Number(r.quantity) +
            " szt." +
            (r.is_spare ? " (zapas)" : "") +
            "</div>",
        )
        .join("") +
      '</div><div class="pages">' +
      (page > 1
        ? '<button data-page="' + (page - 1) + '">Poprzednia</button>'
        : "") +
      "Strona " +
      page +
      (data.next
        ? '<button data-page="' + (page + 1) + '">Następna</button>'
        : "") +
      "</div>";
    box.querySelectorAll("button").forEach(
      (b) =>
        (b.onclick = () => {
          box.scrollIntoView();
          parts(id, +b.dataset.page);
        }),
    );
  } catch (e) {
    box.textContent = "Nie udało się pobrać części. " + e.message;
  } finally {
    button.disabled = false;
  }
}
function render() {
  const [route, query] = location.hash.slice(1).split("?");
  const params = new URLSearchParams(query),
    id = params.get("id"),
    q = params.get("q") || "",
    theme = params.get("theme");
  function link(key, value) {
    const p = new URLSearchParams(params);
    p.delete("page");
    p.set(key, value);
    return "#" + route + "?" + p;
  }
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("active", a.hash === "#" + route));
  document.title =
    (titles[route] || items.get(id)?.[1] || "Katalog LEGO") + " | YourBricks";
  if (route === "produkt") {
    main.innerHTML = detail(items.get(id));
    main.querySelectorAll("[data-type]").forEach(
      (b) =>
        (b.onclick = function toggle() {
          const type = b.dataset.type,
            ids = saved(type);
          try {
            localStorage.setItem(
              "yourbricks." + type,
              JSON.stringify(
                ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
              ),
            );
          } catch {
            alert("Nie udało się zapisać listy w przeglądarce.");
            return;
          }
          const parent = b.parentElement;
          b.outerHTML = listButton(type, id);
          b = parent.querySelector('[data-type="' + type + '"]');
          b.onclick = toggle;
        }),
    );
    const button = main.querySelector("#parts");
    if (button) button.onclick = () => parts(id);
  } else if (route === "onas") {
    main.innerHTML =
      "<h1>O nas</h1><h2>Od fanów dla fanów – Twój świat klocków LEGO®</h2><p>Jestem pasjonatem klocków LEGO®, który postanowił stworzyć platformę dla ludzi takich jak ja – wielbicieli kreatywności, budowania i kolekcjonowania.</p><p>W YourBricks możesz przeglądać zestawy i minifigurki, prowadzić kolekcję oraz planować kolejne zakupy. Listy są zapisane wyłącznie w tej przeglądarce. Wyczyszczenie danych witryny je usunie.</p>";
  } else if (titles[route]) {
    const local = ["kolekcja", "zyczenia"].includes(route);
    let rows =
      route === "serie"
        ? Object.keys(db.themes)
            .map((i) => [i, themeName(i)])
            .sort((a, b) => a[1].localeCompare(b[1]))
        : route === "figurki"
          ? db.figs
          : local
            ? saved(route)
                .map((i) => items.get(i))
                .filter(Boolean)
            : route === "udostepnione"
              ? (params.get("ids") || "")
                  .split(",")
                  .map((i) => items.get(i))
                  .filter(Boolean)
              : db.sets;
    if (theme && route === "zestawy")
      rows = rows.filter((r) => {
        let t = r[5];
        while (t) {
          if (t === theme) return true;
          t = db.themes[t]?.[1];
        }
        return false;
      });
    const words = q.trim().toLowerCase().split(/\s+/);
    rows = rows.filter((r) =>
      words.every((w) => (r[0] + " " + r[1]).toLowerCase().includes(w)),
    );
    const sorts = {
      new: "Najnowsze",
      old: "Najstarsze",
      more: "Najwięcej elementów",
      less: "Najmniej elementów",
      asc: "Numer rosnąco",
      desc: "Numer malejąco",
      name: "Nazwa A–Z",
    };
    const sort = params.get("sort") || (route === "figurki" ? "asc" : "new");
    if (route !== "serie")
      rows.sort((a, b) => {
        const numeric = () => a[0].localeCompare(b[0], "en", { numeric: true });
        switch (sort) {
          case "more":
            return b[2] - a[2];
          case "less":
            return a[2] - b[2];
          case "asc":
            return numeric();
          case "desc":
            return -numeric();
          case "name":
            return a[1].localeCompare(b[1]);
          case "old":
            return (a[4] || 0) - (b[4] || 0);
          default:
            return (b[4] || 0) - (a[4] || 0);
        }
      });
    const pages = Math.ceil(rows.length / 24),
      page = Math.max(1, Math.min(pages, parseInt(params.get("page")) || 1));
    const batch = rows.slice((page - 1) * 24, page * 24);
    let html =
      "<h1>" +
      (theme && db.themes[theme] ? themeName(theme) : titles[route]) +
      "</h1>";
    if (local) html += "<p>Lista zapisana tylko w tej przeglądarce.</p>";
    if (route === "kolekcja" && saved(route).length)
      html += '<button id="share">Udostępnij kopię kolekcji</button>';
    html +=
      '<div class="bar">' +
      search(q, "Nazwa lub numer") +
      (route === "serie"
        ? ""
        : '<select aria-label="Sortowanie">' +
          Object.entries(sorts)
            .filter(([k]) => route !== "figurki" || !["new", "old"].includes(k))
            .map(
              ([k, v]) =>
                '<option value="' +
                k +
                '" ' +
                (sort === k ? "selected" : "") +
                ">" +
                v +
                "</option>",
            )
            .join("") +
          "</select>") +
      "<span>Wyniki: " +
      rows.length +
      "</span></div>";
    html += !rows.length
      ? '<p>Brak wyników. <a href="#zestawy">Przeglądaj zestawy →</a></p>'
      : route === "serie"
        ? '<div class="grid">' +
          batch
            .map(
              ([i, name]) =>
                '<a class="theme" href="#zestawy?theme=' +
                i +
                '">' +
                name +
                "</a>",
            )
            .join("") +
          "</div>"
        : grid(batch);
    html += '<div class="pages">';
    for (let i = 1; i <= pages; i++) {
      if (i === page) html += "<strong>" + i + "</strong>";
      else if (i === 1 || i === pages || Math.abs(i - page) <= 2)
        html += '<a href="' + esc(link("page", i)) + '">' + i + "</a>";
      else if (Math.abs(i - page) === 3) html += " … ";
    }
    main.innerHTML = html + "</div>";
    const select = main.querySelector("select");
    if (select)
      select.onchange = () => (location.hash = link("sort", select.value));
    const share = main.querySelector("#share");
    if (share)
      share.onclick = () =>
        prompt(
          "Skopiuj link do obecnej kolekcji",
          location.href.split("#")[0] +
            "#udostepnione?ids=" +
            encode(saved("kolekcja").join(",")),
        );
  } else {
    const featured = [
      "76261",
      "71819",
      "42172",
      "75375",
      "40627",
      "10293",
      "76271",
      "75341",
      "76434",
      "71814",
      "71411",
      "80047",
      "10333",
      "10327",
      "21353",
      "21349",
      "10391",
    ]
      .map((n) => items.get(n + "-1"))
      .filter(Boolean);
    main.innerHTML =
      '<section class="hero"><h1>Witaj w świecie YourBricks!</h1>' +
      search() +
      '<img src="img/main.png" alt=""></section><div class="bar"><h2>Polecane zestawy</h2><a href="#zestawy">Wszystkie zestawy →</a></div>' +
      grid(
        Array.from(
          { length: 4 },
          () =>
            featured.splice(Math.floor(Math.random() * featured.length), 1)[0],
        ),
      );
  }
  const form = main.querySelector("form");
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault();
      const value = form.querySelector("input").value.trim();
      location.hash = titles[route]
        ? link("q", value)
        : "#zestawy?q=" + encode(value);
    };
  window.scrollTo(0, 0);
}
fetch("catalog.json")
  .then((r) => r.json())
  .then((data) => {
    db = data;
    items = new Map([...db.sets, ...db.figs].map((row) => [row[0], row]));
    document.querySelector("footer span").textContent =
      " · Aktualizacja " + db.date;
    window.addEventListener("hashchange", render);
    render();
  })
  .catch((e) => {
    console.error(e);
    main.textContent =
      "Nie udało się otworzyć katalogu. Odśwież stronę lub sprawdź połączenie.";
  });
