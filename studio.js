const $ = (s) => document.querySelector(s);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const pause = $("#pause");
const reduced = () =>
  motion.matches || document.body.classList.contains("static");
pause.onclick = () => {
  const stop = document.body.classList.toggle("static");
  pause.setAttribute("aria-pressed", String(stop));
  pause.textContent = stop ? "Wznów animacje" : "Wstrzymaj animacje";
};
const paths = {
  search: "M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
  heart: "M12 20S2 14 2 8.7C2 3 8 2 12 6.5 16 2 22 3 22 8.7 22 14 12 20 12 20Z",
  brick:
    "M2 9l10-5 10 5v8l-10 5-10-5z M2 9l10 5 10-5 M12 14v8 M7 6V4l3-1.5V5 M14 5V3l3 1.5V7",
  menu: "M3 8h18M3 16h18",
  close: "M5 5l14 14M5 19L19 5",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  up: "M5 19L19 5M5 5h14v14",
};
const icon = (k) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => e.insertAdjacentHTML("afterbegin", icon(e.dataset.icon)));
const menu = $("#menu");
function openMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.innerHTML = icon(open ? "close" : "menu");
  $("#links").classList.toggle("open", open);
}
menu.onclick = () => openMenu(menu.getAttribute("aria-expanded") === "false");
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") openMenu(false);
});
document.addEventListener("click", (e) => {
  if (
    !e.composedPath().includes(menu) &&
    menu.getAttribute("aria-expanded") === "true"
  )
    openMenu(false);
});
$(".skip").onclick = (e) => {
  e.preventDefault();
  $("main").focus();
};
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelector(".close").onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target === d && e.clientY < d.getBoundingClientRect().top) d.close();
  };
});
$("#find").onclick = () => $("#finder").showModal();
$("#finder form").onsubmit = (e) => {
  e.preventDefault();
  location.hash =
    "zestawy?q=" + encodeURIComponent($("#finder input").value.trim());
  $("#finder").close();
};
export function shareDialog(url) {
  const input = $("#sharing input"),
    copy = $("#sharing .copy");
  input.value = url;
  copy.textContent = "Kopiuj link";
  $("#sharing").showModal();
  input.select();
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = "Skopiowano ✓";
    } catch {
      input.select();
      copy.textContent = "Skopiuj zaznaczony link";
    }
  };
}
const slides = [
  ["10328", "roses", "Bukiet róż"],
  ["42172", "car", "McLaren P1"],
  ["10281", "tree", "Drzewko bonsai"],
];
function block(color, index) {
  return `<div class="fly f${index}" style="--tone:${color}"><div class="block"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>`;
}
const blocks = [
  "#f53119",
  "#ffce00",
  "#fbfaf3",
  "#ffcc00",
  "#e82715",
  "#1379cf",
]
  .map(block)
  .join("");
const star = '<i class="star" aria-hidden="true"><i></i><i></i></i>';
export function ribbon(label) {
  const part = `<span>${label} ${star} ${label} ${star} ${label} ${star} </span>`;
  return `<div class="ribbon" aria-hidden="true">${part}${part}</div>`;
}
export function hero(items) {
  const available = slides.filter(([id]) => items.has(id + "-1"));
  return `<section class="hero">
 <div class="intro">
 <h1><span><img src="img/head.png" alt=""> Zbuduj swój</span><span>własny świat</span><span>LEGO<sup>®</sup><em>${available.map(([id, img]) => `<a href="#produkt?id=${id}-1"><img src="img/${img}.jpg" alt="${id}"></a>`).join("")}</em></span></h1>
 <a class="scene" href="#figurki" aria-label="Przeglądaj minifigurki"><div class="sky">${blocks}</div><img class="pilot" src="img/Benny.webp" alt=""><b>${icon("up")}</b></a>
 <div class="heroActions"><a class="cta" href="#zestawy"><span>Odkryj zestawy</span>${icon("arrow")}</a><button class="quick" id="quick">${icon("search")} Szukaj zestawu</button></div>
 </div>
 <div class="showcase" aria-label="Wybrane zestawy" aria-roledescription="karuzela">
 ${available
   .map(([id, img, label], i) => {
     const row = items.get(id + "-1");
     return `<a class="slide" href="#produkt?id=${row[0]}" ${i ? "hidden" : ""}><img src="img/${img}.jpg" alt="${label}" ${i ? "" : 'fetchpriority="high"'}><div class="caption"><strong>${label}</strong><small>${id} &nbsp; · &nbsp; ${row[2] || "—"} el. &nbsp; · &nbsp; ${row[4]}</small></div></a>`;
   })
   .join("")}
 <div class="slideNav"><button aria-label="Poprzedni zestaw">${icon("arrow")}</button><button aria-label="Następny zestaw">${icon("arrow")}</button></div>
 <div class="tracks">${available.map((s, i) => `<button aria-label="${s[2]}" aria-pressed="${!i}"></button>`).join("")}</div>
 </div></section>${ribbon("kolekcja")}`;
}
export function carousel() {
  $("#quick").onclick = () => $("#finder").showModal();
  const slides = [...document.querySelectorAll(".slide")],
    tabs = [...document.querySelectorAll(".tracks button")];
  let current = 0;
  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, j) => {
      s.hidden = j !== current;
      tabs[j].setAttribute("aria-pressed", String(!s.hidden));
    });
  }
  tabs.forEach((tab, i) => (tab.onclick = () => show(i)));
  $(".slideNav button").onclick = () => show(current - 1);
  $(".slideNav button:last-child").onclick = () => show(current + 1);
  const stage = $(".showcase");
  let x, y;
  stage.ontouchstart = (e) => {
    x = e.touches[0].clientX;
    y = e.touches[0].clientY;
  };
  stage.ontouchend = (e) => {
    const d = x - e.changedTouches[0].clientX;
    if (
      Math.abs(d) > 55 &&
      Math.abs(d) > Math.abs(y - e.changedTouches[0].clientY)
    )
      show(current + Math.sign(d));
  };
}
export function celebrate(button) {
  if (reduced()) return;
  button.animate(
    [
      { transform: "scale(.91)" },
      { transform: "scale(1.045)" },
      { transform: "scale(1)" },
    ],
    { duration: 320 },
  );
  if (!button.classList.contains("chosen")) return;
  const r = button.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const bit = document.createElement("i");
    bit.className = "bit";
    bit.style.cssText = `top:${r.top + 5}px;left:${r.left + r.width / 2}px;background:${["#f73414", "#ffc400", "#1588de"][i % 3]}`;
    document.body.append(bit);
    bit.animate(
      [
        { transform: "translate(0,0)" },
        {
          transform: `translate(${(i - 3.5) * 22}px,${-35 - Math.random() * 66}px) rotate(220deg)`,
          opacity: 0,
        },
      ],
      { duration: 540, easing: "ease-out" },
    ).onfinish = () => bit.remove();
  }
}
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
  },
  { rootMargin: "70px" },
);
export function paint(route) {
  const main = $("main");
  main.dataset.route = route || "start";
  observer.disconnect();
  main
    .querySelectorAll(".card,.theme,.feature,.aboutPhoto")
    .forEach((el, i) => {
      el.style.setProperty("--i", i % 4);
      observer.observe(el);
    });
  if (!reduced())
    main.animate(
      [
        { opacity: 0.3, transform: "translateY(12px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 270, easing: "ease-out" },
    );
  scrollScene();
}
let queued = false;
function scrollScene() {
  queued = false;
  if (reduced()) return;
  const hero = $(".hero");
  if (hero && scrollY < hero.offsetHeight + 200)
    hero.style.setProperty("--shift", Math.min(scrollY * 0.14, 115) + "px");
}
window.addEventListener(
  "scroll",
  () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(scrollScene);
    }
  },
  { passive: true },
);
let hovered;
document.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || reduced()) return;
  const el = e.target.closest(".card,.scene,.slide,article .model");
  if (el !== hovered && hovered) {
    hovered.style.removeProperty("--x");
    hovered.style.removeProperty("--y");
  }
  hovered = el;
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--x", (e.clientX - r.left) / r.width - 0.5);
  el.style.setProperty("--y", (e.clientY - r.top) / r.height - 0.5);
});
