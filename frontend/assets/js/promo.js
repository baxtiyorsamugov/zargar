// SOFIZAR — баннеры из админки (полоса акции, баннер категории; слайды главной — в home.js) и счётчик посещений.
// Счётчик без чужих сервисов: случайный id браузера, без IP; сотрудники, вошедшие в админку, не считаются.
(() => {
  const { $, esc, state, onChange, onRoute } = SZ;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* без хранилища — просто без id */ } },
  };

  /* ---------- посещение ---------- */
  function visit() {
    if (store.get("sz-staff") || navigator.webdriver) return;
    let vid = store.get("sz-vid");
    if (!/^[a-f0-9-]{36}$/.test(vid || "")) { vid = crypto.randomUUID?.() || ""; if (!vid) return; store.set("sz-vid", vid); }
    let source = "direct";
    try {
      const ref = document.referrer ? new URL(document.referrer).hostname : "";
      if (ref && ref !== location.hostname) source = /google\./.test(ref) ? "google" : /yandex\./.test(ref) ? "yandex" : /instagram\./.test(ref) ? "instagram"
        : /(^|\.)t\.me$|telegram\./.test(ref) ? "telegram" : /facebook\.|fb\./.test(ref) ? "facebook" : "other";
    } catch { /* неизвестный источник — прямой заход */ }
    const w = Math.min(screen.width, innerWidth), device = w < 700 ? "mobile" : w < 1100 ? "tablet" : "desktop";
    fetch("/api/stats/hit", { method: "POST", keepalive: true, credentials: "same-origin", headers: { "Content-Type": "application/json", "X-SZ-Request": "1" },
      body: JSON.stringify({ vid, source, device, region: state.region || "" }) }).catch(() => {});
  }
  if (location.protocol.startsWith("http")) setTimeout(visit, 600);

  /* ---------- баннеры ---------- */
  const CACHE = "sz-banners";
  SZ.banners = (async () => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE) || "null");
      if (cached && cached.until > Date.now()) return cached.list;
    } catch { /* нет кеша */ }
    try {
      const res = await fetch("/api/banners", { credentials: "omit" });
      if (!res.ok) return [];
      const list = (await res.json()).banners || [];
      try { sessionStorage.setItem(CACHE, JSON.stringify({ until: Date.now() + 60000, list })); } catch { /* без кеша */ }
      return list;
    } catch { return []; }
  })();
  const forLang = (b) => b.langs.includes(state.lang);
  const linkAttrs = (b) => b.link ? ` href="${esc(b.link)}"${/^https:/.test(b.link) && !b.link.includes(location.hostname) ? ' target="_blank" rel="noopener"' : ""}` : "";

  // полоса акции над шапкой, на всех страницах
  let strips = [];
  function renderStrip() {
    $("#promoStrip")?.remove();
    const b = strips.find(forLang);
    if (!b) return;
    const c = b.content[state.lang] || {};
    const words = [c.title, c.text].filter(Boolean).map(esc).join(" — ");
    const top = $(".topbar"); if (!top) return;
    top.insertAdjacentHTML("beforebegin", `<div class="promo-strip" id="promoStrip">${b.link ? `<a${linkAttrs(b)}>` : "<span>"}${words}${c.button ? ` <b>${esc(c.button)}</b>` : ""}${b.link ? "</a>" : "</span>"}</div>`);
  }

  // баннер категории в каталоге (своя категория или «для всего каталога»)
  let categoryBanners = [], route = "";
  function renderCategory() {
    $("#categoryBanner")?.remove();
    if (!route.startsWith("catalog")) return;
    const cat = route.startsWith("catalog-") ? route.slice(8) : "";
    const b = categoryBanners.filter(forLang).find((x) => x.category === cat) || categoryBanners.filter(forLang).find((x) => !x.category);
    const band = $(".catalog-band"); if (!b || !band) return;
    const c = b.content[state.lang] || {};
    band.insertAdjacentHTML("afterend", `<${b.link ? "a" : "div"} class="category-banner" id="categoryBanner"${linkAttrs(b)}>
      <picture>${b.imageMobile ? `<source media="(max-width: 700px)" srcset="${esc(b.imageMobile)}">` : ""}<img src="${esc(b.imageDesktop)}" alt="${esc(c.title || "")}" loading="lazy" decoding="async"></picture>
      ${c.title || c.text ? `<div class="category-banner-copy">${c.title ? `<b>${esc(c.title)}</b>` : ""}${c.text ? `<span>${esc(c.text)}</span>` : ""}${c.button ? `<em>${esc(c.button)}</em>` : ""}</div>` : ""}
    </${b.link ? "a" : "div"}>`);
  }
  // баннер между карточками каталога: после 8-й карточки, при каждой перерисовке списка
  let listingBanners = [];
  function renderListing() {
    const grid = $("#catGrid"); if (!grid) return;
    const cat = route.startsWith("catalog-") ? route.slice(8) : "";
    const b = listingBanners.filter(forLang).find((x) => x.category === cat) || listingBanners.filter(forLang).find((x) => !x.category);
    const current = $("#listingBanner", grid);
    if (!b) { current?.remove(); return; }
    const cards = [...grid.children].filter((el) => el.id !== "listingBanner");
    if (cards.length < 8) { current?.remove(); return; }
    if (current && current.previousElementSibling === cards[7] && current.dataset.id === b.id && current.dataset.lang === state.lang) return;
    current?.remove();
    const c = b.content[state.lang] || {};
    cards[7].insertAdjacentHTML("afterend", `<${b.link ? "a" : "div"} class="listing-banner" id="listingBanner" data-id="${esc(b.id)}" data-lang="${esc(state.lang)}"${linkAttrs(b)}>
      <picture>${b.imageMobile ? `<source media="(max-width: 700px)" srcset="${esc(b.imageMobile)}">` : ""}<img src="${esc(b.imageDesktop)}" alt="${esc(c.title || "")}" loading="lazy" decoding="async"></picture>
      ${c.title || c.text || c.button ? `<div class="listing-banner-copy">${c.title ? `<b>${esc(c.title)}</b>` : ""}${c.text ? `<span>${esc(c.text)}</span>` : ""}${c.button ? `<em>${esc(c.button)}</em>` : ""}</div>` : ""}
    </${b.link ? "a" : "div"}>`);
  }
  let gridObserver = null;
  function watchGrid() {
    const grid = $("#catGrid"); if (!grid || gridObserver) return;
    gridObserver = new MutationObserver(() => renderListing());
    gridObserver.observe(grid, { childList: true });
  }

  // всплывающее окно: один раз за визит, через 5 секунд, не в корзине и не в кабинете
  let popupBanners = [];
  function showPopup() {
    const page = document.body.dataset.page || $("main[data-page]")?.dataset.page || "";
    if (["cart", "account"].includes(page)) return;
    const b = popupBanners.find(forLang); if (!b) return;
    const key = "sz-popup-" + b.id;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { return; }
    const c = b.content[state.lang] || {};
    const dlg = document.createElement("dialog");
    dlg.className = "promo-popup";
    dlg.setAttribute("aria-label", c.title || "SOFIZAR");
    dlg.innerHTML = `<button type="button" class="promo-popup-close" aria-label="×">×</button>
      <${b.link ? "a" : "div"} class="promo-popup-body"${linkAttrs(b)}>${b.imageDesktop ? `<picture>${b.imageMobile ? `<source media="(max-width: 700px)" srcset="${esc(b.imageMobile)}">` : ""}<img src="${esc(b.imageDesktop)}" alt=""></picture>` : ""}
      ${c.title || c.text || c.button ? `<div class="promo-popup-copy">${c.title ? `<b>${esc(c.title)}</b>` : ""}${c.text ? `<span>${esc(c.text)}</span>` : ""}${c.button ? `<em class="btn btn-dark">${esc(c.button)}</em>` : ""}</div>` : ""}</${b.link ? "a" : "div"}>`;
    document.body.append(dlg);
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.querySelector(".promo-popup-close").addEventListener("click", close);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    dlg.showModal();
  }

  onRoute((r) => { route = r; renderCategory(); renderListing(); });
  onChange(() => { renderStrip(); renderCategory(); renderListing(); });
  SZ.banners.then((list) => {
    strips = list.filter((b) => b.slot === "strip");
    categoryBanners = list.filter((b) => b.slot === "category");
    listingBanners = list.filter((b) => b.slot === "listing");
    popupBanners = list.filter((b) => b.slot === "popup");
    renderStrip(); renderCategory();
    if (listingBanners.length) { watchGrid(); renderListing(); }
    if (popupBanners.length) setTimeout(showPopup, 5000);
  });
})();
