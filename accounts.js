import { createClient } from "@supabase/supabase-js";
import { url, key } from "./config.js";

const client =
  url && key
    ? createClient(url, key, { auth: { storageKey: "yourbricks.auth" } })
    : null;
const guest = (type) =>
  JSON.parse(localStorage.getItem("yourbricks." + type) || "[]");
let user = null,
  lists = null,
  version = 0,
  failed = false,
  recovery = false,
  refresh;
const base = location.origin + location.pathname;
const accountLink = document.querySelector("#account");
const table = () => client.from("yourbricks_items");
export const saved = (type) => (user ? lists?.[type] || [] : guest(type));
export const signedIn = () => !!user;
export const unavailable = () => !!user && !lists;

async function loadLists() {
  const v = ++version,
    owner = user.id;
  const result = { kolekcja: [], zyczenia: [] };
  failed = false;
  try {
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await table()
        .select("list_name,product_id")
        .eq("owner_id", owner)
        .order("list_name")
        .order("product_id")
        .range(offset, offset + 499);
      if (error) throw error;
      if (v !== version) return;
      for (const r of data) result[r.list_name].push(r.product_id);
      if (data.length < 500) break;
    }
    lists = result;
  } catch {
    if (v !== version) return;
    failed = true;
    lists = null;
  }
  refresh();
}
export async function change(type, id) {
  const ids = saved(type),
    remove = ids.includes(id);
  const next = remove ? ids.filter((x) => x !== id) : [...ids, id];
  if (!user) {
    localStorage.setItem("yourbricks." + type, JSON.stringify(next));
    return;
  }
  if (!lists) throw Error();
  const row = { owner_id: user.id, list_name: type, product_id: id },
    v = version;
  const query = remove
    ? table().delete().match(row)
    : table().upsert(row, { ignoreDuplicates: true });
  const { error } = await query;
  if (error || v !== version) throw Error();
  lists[type] = next;
}
export function start(render) {
  refresh = render;
  if (!client) {
    render();
    return;
  }
  accountLink.hidden = false;
  let initial = true;
  client.auth.onAuthStateChange((event, session) => {
    const next = session?.user || null;
    if (event === "PASSWORD_RECOVERY") {
      recovery = true;
      location.hash = "konto";
    }
    if (!initial && next?.id === user?.id && event !== "PASSWORD_RECOVERY")
      return;
    initial = false;
    version++;
    user = next;
    if (!user) recovery = false;
    lists = null;
    failed = false;
    accountLink.textContent = user ? "Moje konto" : "Zaloguj się";
    render();
    if (user)
      setTimeout(() => {
        if (user === next) loadLists();
      }, 0);
  });
}
export function status(main) {
  main.innerHTML = failed
    ? "<p>Nie udało się odczytać list.</p><button>Spróbuj ponownie</button>"
    : "<p>Wczytywanie list…</p>";
  const retry = main.querySelector("button");
  if (retry)
    retry.onclick = () => {
      retry.disabled = true;
      loadLists();
    };
}
function collectionTotal(ids, items) {
  let total = 0, missing = 0;
  for (const id of ids) {
    const count = items.get(id)?.[2];
    if (count > 0) total += count;
    else missing++;
  }
  const value = total.toLocaleString("pl-PL", { useGrouping: "always" });
  const label = missing && !total ? "Brak danych" : (missing ? "Co najmniej " : "") + value;
  return `<div class="piece-total">Klocki w kolekcji<strong>${label}</strong>
    ${missing ? `<small>Pozycje bez podanej liczby elementów: ${missing}</small>` : ""}
  </div>`;
}

export function account(main, route, items) {
  if (!client) return false;
  if (!recovery && !["konto", "rejestracja", "odzyskaj"].includes(route))
    return false;
  window.scrollTo(0, 0);
  document.title = "Konto | YourBricks";
  if (user && !recovery) {
    main.innerHTML =
      '<section class="account"><h1>Moje konto</h1><p id="email"></p><div id="summary"></div><p role="status"></p><button id="logout">Wyloguj się</button></section>';
    main.querySelector("#email").textContent = user.email;
    const summary = main.querySelector("#summary");
    if (!lists) status(summary);
    else {
      summary.innerHTML =
        '<a href="#kolekcja">Twoja kolekcja · ' +
        lists.kolekcja.length +
        ' →</a><a href="#zyczenia">Lista życzeń · ' +
        lists.zyczenia.length +
        " →</a>" + collectionTotal(lists.kolekcja, items);
      const local = ["kolekcja", "zyczenia"].flatMap((type) =>
        guest(type)
          .filter((id) => !lists[type].includes(id))
          .map((id) => ({
            owner_id: user.id,
            list_name: type,
            product_id: id,
          })),
      );
      if (local.length) {
        summary.insertAdjacentHTML(
          "beforeend",
          '<p>Na tym urządzeniu są też listy gościa. Skopiuj je tylko wtedy, gdy należą do Ciebie.</p><button id="copy">Skopiuj na konto (' +
            local.length +
            ")</button>",
        );
        const copy = summary.querySelector("#copy");
        copy.onclick = async () => {
          copy.disabled = true;
          const { error } = await table().upsert(local, {
            ignoreDuplicates: true,
          });
          if (error) {
            copy.disabled = false;
            main.querySelector("[role=status]").textContent =
              "Nie udało się skopiować list.";
          } else if (user?.id === local[0].owner_id) await loadLists();
        };
      }
    }
    main.querySelector("#logout").onclick = async () => {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) alert("Wylogowanie nie powiodło się. Spróbuj ponownie.");
      else location.hash = "start";
    };
    return true;
  }
  const register = route === "rejestracja",
    reset = route === "odzyskaj",
    fresh = register || recovery;
  const title = recovery
    ? "Ustaw nowe hasło"
    : register
      ? "Załóż konto"
      : reset
        ? "Odzyskaj hasło"
        : "Zaloguj się";
  main.innerHTML =
    '<form class="account"><h1>' +
    title +
    "</h1><p>Twoja kolekcja i lista życzeń na każdym urządzeniu.</p>" +
    (recovery
      ? ""
      : '<label>E-mail<input name="email" type="email" autocomplete="email" required></label>') +
    (reset && !recovery
      ? ""
      : '<label>Hasło<input name="password" type="password" autocomplete="' +
        (fresh ? "new" : "current") +
        '-password" minlength="8" required></label>') +
    (fresh
      ? '<small>Minimum 8 znaków</small><label>Powtórz hasło<input name="repeat" type="password" autocomplete="new-password" required></label>'
      : "") +
    '<p role="status"></p><button>' +
    (reset && !recovery ? "Wyślij link" : title) +
    "</button>" +
    (recovery
      ? '<a href="#start">Anuluj</a>'
      : register || reset
        ? '<a href="#konto">Wróć do logowania</a>'
        : '<a href="#rejestracja">Nie masz konta? Zarejestruj się</a><a href="#odzyskaj">Nie pamiętam hasła</a>') +
    "</form>";
  const form = main.querySelector("form"),
    msg = form.querySelector("[role=status]"),
    button = form.querySelector("button");
  if (recovery)
    form.querySelector("a").onclick = () => {
      recovery = false;
    };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const { email, password, repeat } = Object.fromEntries(new FormData(form));
    if (fresh && repeat !== password) {
      msg.textContent = "Hasła się różnią.";
      return;
    }
    button.disabled = true;
    msg.textContent = "Proszę czekać…";
    try {
      const result = recovery
        ? await client.auth.updateUser({ password })
        : reset
          ? await client.auth.resetPasswordForEmail(email, { redirectTo: base })
          : register
            ? await client.auth.signUp({
                email,
                password,
                options: { emailRedirectTo: base },
              })
            : await client.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (recovery) {
        recovery = false;
        location.hash = "konto";
        refresh();
      } else if (reset || !result.data.session) {
        form.reset();
        msg.textContent =
          "Sprawdź pocztę i folder spam. Jeśli adres może otrzymać wiadomość, znajdziesz w niej link.";
      } else location.hash = "konto";
    } catch (err) {
      msg.textContent =
        err.status === 429
          ? "Za dużo prób. Spróbuj później."
          : err.code === "email_not_confirmed"
            ? "Potwierdź adres e-mail przed logowaniem."
            : err.code === "invalid_credentials"
              ? "Nieprawidłowy e-mail lub hasło."
              : "Operacja nie powiodła się. Sprawdź dane i spróbuj ponownie.";
    } finally {
      button.disabled = false;
    }
  };
  return true;
}

export const valuationOwner = () => user?.id || "guest";
