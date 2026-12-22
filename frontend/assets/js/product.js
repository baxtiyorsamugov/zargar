// SOFIZAR — карточка товара: галерея, металл, размер, характеристики, похожие товары.
(() => {
  const { t, PRODUCTS, byId, state, money, grams, sizeLabel, spec, href, esc, extend, onRoute, renderProductCards, addToCart, removeOneFromCart, $, $$, onChange } = SZ;
  const root = $('main[data-page="product"]'); if (!root) return;

  extend({
    uz: { addToCart: "Savatga qoʻshish", inCartAdded: "Savatga qoʻshildi", sizeGuide: "Razmerni qanday bilish", pickSize: "Razmerni tanlang",
      sizeRing: "Uzuk razmeri", sizeLen: "Uzunligi", sku: "Artikul", perkPickup: "Bosh ofisdan olib ketish — bepul, ertaga",
      perkCourier: "Oʻzbekiston boʻylab bepul yetkazib berish", perkCert: "Proba tamgʻasi va sertifikat bilan", bonusFor: (n) => `Xarid uchun +${n} bonus ball`,
      descTitle: "Tavsif", specTitle: "Xususiyatlar", careTitle: "Parvarish", related: "Oʻxshash mahsulotlar", gotIt: "Tushunarli",
      careText: "Uxlashdan, jismoniy ishlardan, basseyn va hammomdan oldin yechib qoʻying. Suv, atir, kosmetika va kimyoviy vositalardan saqlang. Har bir buyumni yumshoq qoplamali alohida qutida saqlang, har 2–3 oyda ehtiyotkorlik bilan tozalang.", careMore: "Parvarish qoidalari va kafolat shartlari",
      spCat: "Toifa", spMetal: "Metall", spProbe: "Proba", spWeight: "Vazni", spSizes: "Razmerlar", spMaker: "Ishlab chiqaruvchi", maker: "SOFIZAR zavodi, Oʻzbekiston",
      ringGuide: "Razmer — uzukning ichki diametri millimetrda. Oʻzingizdagi uzukning ichini oʻlchang yoki doʻkonda bepul oʻlchab beramiz.",
      lenGuide: "Zanjir va bilaguzuk uzunligi santimetrda. Bilagingizni ip bilan oʻlchab, 1–2 sm qoʻshing.",
      thSize: "Razmer", thDiam: "Diametr, mm", thLen: "Uzunlik", thFits: "Kimga mos", fitS: "Ingichka barmoq / bilak", fitM: "Oʻrtacha", fitL: "Keng", },
    ru: { addToCart: "В корзину", inCartAdded: "Добавлено в корзину", sizeGuide: "Как узнать размер", pickSize: "Выберите размер",
      sizeRing: "Размер кольца", sizeLen: "Длина", sku: "Артикул", perkPickup: "Самовывоз из главного офиса — бесплатно, завтра",
      perkCourier: "Бесплатная доставка по всему Узбекистану", perkCert: "С клеймом пробы и сертификатом", bonusFor: (n) => `+${n} бонусных баллов за покупку`,
      descTitle: "Описание", specTitle: "Характеристики", careTitle: "Уход", related: "Похожие украшения", gotIt: "Понятно",
      careText: "Снимайте украшения перед сном, физической работой, бассейном и баней. Берегите их от воды, парфюмерии, косметики и химических средств. Храните каждое изделие в отдельном футляре с мягкой обивкой и бережно чистите раз в 2–3 месяца.", careMore: "Правила ухода и гарантийные условия",
      spCat: "Категория", spMetal: "Металл", spProbe: "Проба", spWeight: "Вес", spSizes: "Размеры", spMaker: "Производитель", maker: "Завод SOFIZAR, Узбекистан",
      ringGuide: "Размер — это внутренний диаметр кольца в миллиметрах. Измерьте своё кольцо изнутри или приходите в магазин — измерим бесплатно.",
      lenGuide: "Длина цепи и браслета — в сантиметрах. Измерьте запястье ниткой и прибавьте 1–2 см.",
      thSize: "Размер", thDiam: "Диаметр, мм", thLen: "Длина", thFits: "Кому подойдёт", fitS: "Тонкий палец / запястье", fitM: "Средний", fitL: "Широкий", },
    en: { addToCart: "Add to bag", inCartAdded: "Added to bag", sizeGuide: "How to find your size", pickSize: "Choose a size",
      sizeRing: "Ring size", sizeLen: "Length", sku: "SKU", perkPickup: "Head office pickup — free, ready tomorrow",
      perkCourier: "Free delivery across Uzbekistan", perkCert: "Hallmarked and certified", bonusFor: (n) => `+${n} bonus points with this purchase`,
      descTitle: "Description", specTitle: "Details", careTitle: "Care", related: "You may also like", gotIt: "Got it",
      careText: "Take your jewelry off before sleep, physical work, the pool or sauna. Keep it away from water, perfume, cosmetics and chemicals. Store each piece in its own soft-lined case and clean it gently every 2–3 months.", careMore: "Care guidelines and warranty conditions",
      spCat: "Category", spMetal: "Metal", spProbe: "Hallmark", spWeight: "Weight", spSizes: "Sizes", spMaker: "Maker", maker: "SOFIZAR factory, Uzbekistan",
      ringGuide: "Size is the inner diameter of the ring in millimetres. Measure a ring you own or visit our store for a free sizing.",
      lenGuide: "Chain and bracelet length is in centimetres. Measure your wrist with a thread and add 1–2 cm.",
      thSize: "Size", thDiam: "Diameter, mm", thLen: "Length", thFits: "Fits", fitS: "Slim finger / wrist", fitM: "Average", fitL: "Wide", },
  });

  const local = { id: 1, size: null, weight: null };
  let renderedGallery;
  let renderedSizes;
  const cur = () => byId(local.id) || PRODUCTS[0];
  const addButton = $("#pdAdd", root);
  const removeButton = $("#pdRemove", root);

  function render() {
    $("#pdCareLink", root).href = href("warranty");
    const p = cur(), siblings = PRODUCTS.filter((x) => x.key === p.key);
    const quantity = SZ.cartCount(p.id);
    const count = $(".product-cart-count", addButton);
    addButton.classList.toggle("added", state.addedProducts.has(p.id));
    count.hidden = quantity === 0;
    $("[data-i18n=addToCart]", addButton).textContent = t("addToCart");
    // что получит покупатель: изделие из наличия (вес и цена из 1С) или предзаказ
    const o = SZ.offer(p, local.size ?? (p.sizes ? undefined : null), local.weight);
    const chosen = !p.sizes || local.size != null;
    const isPre = chosen ? o.type === "preorder" : p.preorder;
    const note = $("#pdPreorder", root); note.hidden = !isPre;
    note.textContent = !isPre ? "" : p.sizes && local.size != null ? t("preorderSizeNote", sizeLabel(p, local.size)) : t("preorderNote");
    count.textContent = quantity;
    addButton.setAttribute("aria-label", t("addToCart") + (quantity ? " · " + t("cart") + ": " + quantity : ""));
    removeButton.hidden = quantity === 0;
    removeButton.setAttribute("aria-label", t("removeOne") + ": " + t(p.key));
    document.title = `${t(p.key)} — SOFIZAR`;
    $("#pCrumbs", root).innerHTML = [[href("home"), t("home") || "Home"], [href("catalog"), t("catalog")], [href("catalog-" + p.cat), t("c_" + p.cat)]]
      .map(([h, l]) => `<a href="${h}">${esc(l)}</a><svg class="ico"><use href="#i-chev"/></svg>`).join("") + `<span>${esc(t(p.key))}</span>`;

    // Cart, favorites and size updates must not reload the product photograph.
    const galleryKey = p.id + ":" + state.lang;
    if (renderedGallery !== galleryKey) {
      $("#gMain", root).innerHTML = `<div class="g-frame metal-${p.metal}"><span class="media-slot"><img src="assets/img/${p.img}" alt="${esc(t(p.key))}" decoding="async"></span></div>`
        + (p.preorder ? `<span class="tag out">${t("preorder")}</span>` : p.old ? `<span class="tag sale">−${Math.round((1 - p.price / p.old) * 100)}%</span>` : p.tabs.includes("new") ? `<span class="tag">${t("tagNew")}</span>` : "") + (p.vip ? '<span class="tag vip">VIP</span>' : "");
      $("#gThumbs", root).innerHTML = `<button class="g-thumb metal-${p.metal}" role="tab" aria-selected="true" aria-label="${esc(t(p.key))}"><span class="media-slot"><img src="assets/img/${p.img}" alt="" decoding="async"></span></button>`;
      renderedGallery = galleryKey;
    }

    $("#pdTags", root).innerHTML = `<span class="pill pill-ready">${t("m_" + p.metal)} ${p.probe}</span>`;
    $("#pdName", root).textContent = t(p.key);
    $("#pdSku", root).textContent = `${t("sku")}: ${p.sku}`;
    const shownPrice = chosen ? o.price : p.price;
    $("#pdPrice", root).innerHTML = `<b>${!chosen && p.priceMax > p.price ? t("priceFrom", money(shownPrice)) : money(shownPrice)}</b>${p.old ? `<s>${money(p.old)}</s><span class="save">−${money(p.old - p.price)}</span>` : ""}`;

    // несколько изделий разного веса в наличии — покупатель выбирает вес (по умолчанию самое лёгкое)
    const wb = $("#pdWeightBlock", root);
    const ws = chosen && o.type === "stock" && o.variants ? o.variants : [];
    wb.hidden = ws.length < 2;
    if (ws.length >= 2) {
      $("#pdWeightLabel", root).textContent = t("weightLabel");
      $("#pdWeights", root).innerHTML = ws.map((v) => `<button class="size-chip weight-chip" role="radio" aria-checked="${v.w === o.weight}" data-weight="${v.w}">${grams(v.w)}<small>${money(v.price)}</small></button>`).join("");
    }

    $("#pdMetalName", root).textContent = `${t("m_" + p.metal)} ${p.probe}`;
    $("#pdMetals", root).innerHTML = siblings.map((s) => `<a class="mswatch metal-${s.metal} ${s.id === p.id ? "is-on" : ""}" href="${href("product-" + s.id)}" aria-label="${t("m_" + s.metal)} ${s.probe}" aria-current="${s.id === p.id}">
      <span class="media-slot"><img src="assets/img/${s.img}" alt=""></span><small>${money(s.price).replace(/ .*$/, "")}</small></a>`).join("");

    const hasSizes = !!p.sizes;
    $("#pdSizeBlock", root).hidden = !hasSizes;
    if (hasSizes) {
      $("#pdSizeLabel", root).textContent = p.unit ? t("sizeLen") : t("sizeRing");
      if (renderedSizes !== galleryKey) {
        $("#pdSizes", root).innerHTML = p.sizes.map((s) => {
          const pre = !(p.sizeInfo?.[s]?.stock > 0) && (p.sizeInfo || p.sizeFromComment);
          return `<button class="size-chip${pre ? " is-preorder" : ""}" role="radio" aria-checked="${local.size === s}" data-size="${s}"${pre ? ` title="${esc(t("sizePreorder"))}"` : ""}>${sizeLabel(p, s)}</button>`;
        }).join("");
        renderedSizes = galleryKey;
      } else {
        $$("#pdSizes .size-chip", root).forEach((button) => {
          button.setAttribute("aria-checked", local.size === Number(button.dataset.size));
        });
      }
    }
    const fav = $("#pdFav", root); fav.dataset.fav = p.id; fav.setAttribute("aria-pressed", state.favs.has(p.id));
    $("#pdBonus", root).textContent = t("bonusFor", Math.round(p.price * 0.01).toLocaleString("ru-RU").replace(/\s/g, " "));

    const desc = t("d_" + p.key) || "";
    $("#pdDesc", root).textContent = desc;
    $("#pdDesc", root).closest("details").hidden = !desc;
    const rows = [[t("spCat"), t("c_" + p.cat)], [t("spMetal"), t("m_" + p.metal)], [t("spProbe"), p.probe], [t("spWeight"), chosen && o.weight ? grams(o.weight) : "≈ " + grams(p.w)],
      ...(hasSizes ? [[t("spSizes"), p.sizes.map((s) => sizeLabel(p, s)).join(", ")]] : []), [t("sku"), p.sku], [t("spMaker"), t("maker")]];
    $("#pdSpec", root).innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");

    const rel = PRODUCTS.filter((x) => x.id !== p.id && (x.cat === p.cat || x.key === p.key)).sort((a, b) => (b.inStock - a.inStock) || (b.metal === p.metal) - (a.metal === p.metal) || b.pop - a.pop).slice(0, 4);
    renderProductCards($("#pdRelated", root), rel, { noTag: true });
    $("#relMore", root).href = href("catalog-" + p.cat);
  }

  onRoute((r) => {
    if (!r.startsWith("product-")) return;
    const found = byId(r.slice(8)) || PRODUCTS[0];
    if (found.id !== local.id) { local.size = null; local.weight = null; }
    local.id = found.id;
    $("#pdSizeErr", root).hidden = true;
    render();
  });

  root.addEventListener("click", (e) => {
    const wt = e.target.closest(".weight-chip");
    if (wt) { local.weight = +wt.dataset.weight; render(); return; }
    const sz = e.target.closest(".size-chip");
    if (sz) { local.size = +sz.dataset.size; local.weight = null; $("#pdSizeErr", root).hidden = true; render(); }
  });
  addButton.addEventListener("click", () => {
    const p = cur();
    if (p.sizes && local.size == null) {
      const err = $("#pdSizeErr", root); err.textContent = t("pickSize"); err.hidden = false;
      $("#pdSizes .size-chip", root)?.focus(); return;
    }
    addToCart(p.id, local.size ?? undefined, local.weight ?? undefined);
  });
  removeButton.addEventListener("click", () => {
    const restoreFocus = document.activeElement === removeButton;
    removeOneFromCart(cur().id, local.size);
    if (restoreFocus && removeButton.hidden) addButton.focus({ preventScroll: true });
  });

  // Таблица размеров
  const dlg = $("#sizeGuide", root);
  $("#sizeGuideBtn", root).addEventListener("click", () => {
    const p = cur();
    $("#sgText", root).textContent = p.unit ? t("lenGuide") : t("ringGuide");
    const fit = (i, n) => t(i < n / 3 ? "fitS" : i < (2 * n) / 3 ? "fitM" : "fitL");
    $("#sgTable", root).innerHTML = `<thead><tr><th>${t("thSize")}</th><th>${p.unit ? t("thLen") : t("thDiam")}</th><th>${t("thFits")}</th></tr></thead><tbody>`
      + p.sizes.map((s, i) => `<tr><td>${sizeLabel(p, s)}</td><td>${p.unit ? sizeLabel(p, s) : String(s.toFixed(1)).replace(".", state.lang === "en" ? "." : ",")}</td><td>${fit(i, p.sizes.length)}</td></tr>`).join("") + "</tbody>";
    dlg.showModal();
  });
  $("#sgClose", root).addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  onChange(render);
})();
