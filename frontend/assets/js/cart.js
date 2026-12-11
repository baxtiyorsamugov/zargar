// SOFIZAR — cart and authenticated, idempotent server checkout.
(() => {
  const { t, PRODUCTS, byId, state, store, money, grams, sizeLabel, spec, href, esc, $, $$, toast, saveCart, cartCount, renderProductCards, onChange } = SZ;
  const root = $('main[data-page="cart"]'); if (!root) return;

  const COURIER_FEE = 0; // доставка по Узбекистану бесплатная
  const PROMOS = {}; // Only configured server promotions may reduce a real order.
  const local = { promo: null, receive: "pickup" };

  function totals() {
    let full = 0, price = 0;
    state.cart.forEach((l) => { const p = byId(l.id), unit = SZ.lineOffer(l).price; full += (p.old || unit) * l.qty; price += unit * l.qty; });
    const promoOff = local.promo ? price * PROMOS[local.promo] : 0;
    const delivery = local.receive === "courier" ? COURIER_FEE : 0;
    const total = price - promoOff + delivery;
    return { full, discount: full - price + promoOff, delivery, total, bonus: Math.round((price - promoOff) * 0.01) };
  }

  function lineHTML(l, i) {
    const p = byId(l.id), o = SZ.lineOffer(l);
    const sizes = p.sizes ? `
      <label class="mini-field"><span>${t("size")}</span>
        <select data-size="${i}">${p.sizes.map((s) => `<option value="${s}" ${s === l.size ? "selected" : ""}>${sizeLabel(p, s)}</option>`).join("")}</select>
      </label>` : "";
    return `
    <li class="cart-line">
      <a class="cl-img metal-${p.metal}" href="${href("product-" + p.id)}"><span class="media-slot"><img src="assets/img/${p.img}" alt="${esc(t(p.key))}"></span></a>
      <div class="cl-info">
        <a class="cl-name" href="${href("product-" + p.id)}">${t(p.key)}</a>
        <span class="p-meta">${spec(p)}</span>
        ${o.weight ? `<span class="cl-weight">${t("lineWeight", grams(o.weight))}</span>` : ""}
        ${o.type === "preorder" ? `<span class="cl-preorder">${t("preorder")}</span>` : ""}
        ${o.gone ? `<span class="cl-gone">${t("lineGone")}</span>` : ""}
        <div class="cl-controls">
          ${sizes}
          <div class="stepper" role="group" aria-label="${esc(t("qty"))}">
            <button data-dec="${i}" aria-label="−" ${l.qty === 1 ? "disabled" : ""}><svg class="ico"><use href="#i-minus"/></svg></button>
            <output aria-live="polite">${l.qty}</output>
            <button data-inc="${i}" aria-label="+"><svg class="ico"><use href="#i-plus"/></svg></button>
          </div>
        </div>
      </div>
      <div class="cl-side">
        <span class="cl-price">${p.old ? `<s>${money(p.old * l.qty)}</s>` : ""}<b>${money(o.price * l.qty)}</b></span>
        <div class="cl-actions">
          <button class="icon-text" data-fav="${p.id}" aria-pressed="${state.favs.has(p.id)}"><svg class="ico"><use href="#i-heart"/></svg><span>${t("toFav")}</span></button>
          <button class="icon-text" data-remove="${i}"><svg class="ico"><use href="#i-trash"/></svg><span>${t("remove")}</span></button>
        </div>
      </div>
    </li>`;
  }

  function render() {
    const n = cartCount(), empty = n === 0, s = totals();
    $("#cartFull", root).hidden = empty;
    $("#cartEmpty", root).hidden = !empty;
    $("#cartSub", root).textContent = empty ? t("cartEmptySub") : t("cartSub", n, money(s.total));
    if (empty) return;

    $("#cartLines", root).innerHTML = state.cart.map(lineHTML).join("");
    // в заказе есть изделия под заказ — срок до 10 рабочих дней вместо «завтра» / «2–3 дня» (оферта п. 5.1–5.2)
    const hasPreorder = state.cart.some((l) => SZ.lineOffer(l).type === "preorder");
    $("#cartPreorder", root).hidden = !hasPreorder;
    $("#cartPreorder", root).textContent = hasPreorder ? t("preorderCart") : "";
    $$("[data-href]", root).forEach((el) => { el.href = SZ.href(el.dataset.href); });
    $("#sumItemsLabel", root).textContent = `${t("subtotal")} (${n})`;
    $("#sumItems", root).textContent = money(s.full);
    $("#sumDiscRow", root).hidden = s.discount === 0;
    $("#sumDisc", root).textContent = "−" + money(s.discount);
    $("#sumDel", root).textContent = s.delivery ? money(s.delivery) : t("free");
    $("#sumDel", root).classList.toggle("free", !s.delivery);
    $("#sumTotal", root).textContent = money(s.total);
    $("#bonusEarn", root).hidden = true;

    const inCart = new Set(state.cart.map((l) => l.id));
    const recs = PRODUCTS.filter((p) => !inCart.has(p.id)).sort((a, b) => b.pop - a.pop);
    $(".recs", root).hidden = recs.length === 0;
    renderProductCards($("#recs", root), recs.slice(0, 3), { noTag: true });
  }

  // Количество, размер, удаление
  root.addEventListener("click", (e) => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), rm = e.target.closest("[data-remove]");
    if (inc) {
      // изделий этого веса больше нет — следующее добавится другим весом или под заказ
      const l = state.cart[+inc.dataset.inc], o = SZ.lineOffer(l);
      if (o.type === "stock" && o.left != null && l.qty >= o.left) SZ.addToCart(l.id, l.size); else { l.qty++; saveCart(); }
    }
    if (dec) { const l = state.cart[+dec.dataset.dec]; if (l.qty > 1) { l.qty--; saveCart(); } }
    if (rm) {
      const i = +rm.dataset.remove, [line] = state.cart.splice(i, 1);
      saveCart();
      toast(t("removed"), { label: t("undo"), fn: () => { state.cart.splice(i, 0, line); saveCart(); } });
    }
  });
  root.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-size]"); if (!sel) return;
    const i = +sel.dataset.size, l = state.cart[i], size = +sel.value;
    // другой размер — другое изделие: подбираем вес в наличии или предзаказ
    const o = SZ.offer(byId(l.id), size, null);
    const twin = state.cart.findIndex((x, j) => j !== i && x.id === l.id && x.size === size && (x.type || "stock") === o.type && (x.weight ?? null) === (o.weight ?? null));
    if (twin >= 0) { state.cart[twin].qty += l.qty; state.cart.splice(i, 1); } else Object.assign(l, { size, weight: o.weight, type: o.type });
    saveCart();
  });

  // Способ получения
  $("#receive", root).addEventListener("change", (e) => {
    local.receive = e.target.value;
    $("#storeField", root).hidden = local.receive !== "pickup";
    $("#addrField", root).hidden = local.receive !== "courier";
    if (local.receive === "courier") openMap();
    render();
  });

  // Курьер: точка доставки на карте — адрес подставляется сам, курьер получит координаты
  let mapReady = null;
  function openMap() {
    if (!window.SZMap) return;
    mapReady = mapReady || SZMap.mount($("#addrField", root), {
      lang: state.lang, t,
      initial: local.location,
      onChange: ({ lat, lng, address }) => {
        local.location = { lat, lng };
        if (address) $("#addrInput", root).value = address;
      },
    }).catch(() => { mapReady = null; }); // карта не загрузилась — остаётся ручной ввод адреса
    mapReady.then?.((map) => map && setTimeout(() => map.invalidateSize(), 50));
  }

  // Промокод
  $("#promoForm", root).addEventListener("submit", (e) => {
    e.preventDefault();
    const code = $("#promoInput", root).value.trim().toUpperCase(), msg = $("#promoMsg", root);
    msg.hidden = false;
    if (PROMOS[code]) { local.promo = code; msg.textContent = t("promoOk"); msg.className = "promo-msg ok"; }
    else { local.promo = null; msg.textContent = t("promoBad"); msg.className = "promo-msg bad"; }
    render();
  });

  // Оформление
  const dlg = $("#checkout", root);
  const auth = SZAuth;
  let pending = null, sending = false;
  const pendingKey = () => 'sz-pending-order:' + auth.user?.id;
  function loadPending() {
    try { pending = JSON.parse(sessionStorage.getItem(pendingKey())) || null; } catch { pending = null; }
  }
  function savePending(value) {
    pending = value;
    try { value ? sessionStorage.setItem(pendingKey(), JSON.stringify(value)) : sessionStorage.removeItem(pendingKey()); } catch { /* In-memory retries still use the same key. */ }
  }
  function lockCheckout(locked) { $$("#coForm input:not([readonly])", root).forEach(input => { input.readOnly = locked; }); }
  // заказ принимается только после оплаты: пока онлайн-оплата не подключена, оформление закрыто
  let paymentsEnabled = true;
  auth.api('/config').then((config) => {
    paymentsEnabled = !!config.paymentsEnabled;
    $("#checkoutBtn", root).disabled = !paymentsEnabled;
    const note = $(".pay-note", root);
    note.dataset.i18n = paymentsEnabled ? "payNote" : "payClosed"; note.textContent = t(note.dataset.i18n);
  }).catch(() => {});
  $("#checkoutBtn", root).addEventListener("click", async (event) => {
    if (!paymentsEnabled) return;
    const button = event.currentTarget; button.disabled = true;
    let user;
    try { user = await auth.require(); } finally { button.disabled = false; }
    if (!user) return;
    loadPending();
    if (pending) $("#coComment", root).value = pending.body.comment;
    $("#coName", root).value = user.first; $("#coLast", root).value = user.last; $("#coPhone", root).value = user.phone;
    if (!$("#addrInput", root).value && user.addresses[0]) $("#addrInput", root).value = user.addresses[0].text;
    $("#checkoutError", root).textContent = pending ? t('orderRetry') : '';
    lockCheckout(!!pending);
    $("#coStep", root).hidden = false; $("#coDone", root).hidden = true;
    $("#coSummary", root).textContent = `${t("cartSub", pending ? pending.body.items.reduce((n, l) => n + l.qty, 0) : cartCount(), money(pending ? pending.body.expectedTotal : totals().total))}. ${t((pending?.body.receive || local.receive) === "pickup" ? "pickup" : "courier")}.`;
    dlg.showModal();
  });
  $("#coCancel", root).addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $("#coForm", root).addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    const errorBox = $("#checkoutError", root), first = $("#coName", root), last = $("#coLast", root);
    errorBox.textContent = '';
    if (!auth.user) { dlg.close(); return; }
    if (!pending && (!first.value.trim() || !last.value.trim())) { errorBox.textContent = t('profileRequired'); return (!first.value.trim() ? first : last).focus(); }
    if (!$("#coConsent", root).checked) { errorBox.textContent = t('consentRequired'); return $("#coConsent", root).focus(); }
    if (!pending && local.receive === 'courier' && $("#addrInput", root).value.trim().length < 8) { errorBox.textContent = t(local.location ? 'addressRequired' : 'mapPointRequired'); return; }
    const submit = $('[type="submit"]', e.target); sending = true; submit.disabled = true;
    try {
      if (!pending) {
        await auth.saveProfile({ first: first.value.trim(), last: last.value.trim() });
        savePending({ key: crypto.randomUUID(), body: { items: state.cart.map(l => ({ id: l.id, size: l.size ?? null, weight: l.weight ?? null, type: l.type || 'stock', qty: l.qty })),
          receive: local.receive,
          address: [$("#addrInput", root).value.trim(), $("#addrFlat", root).value.trim()].filter(Boolean).join(", "),
          ...(local.receive === 'courier' && local.location ? { location: local.location } : {}),
          comment: $("#coComment", root).value.trim(), expectedTotal: totals().total } });
      }
      lockCheckout(true);
      const result = await auth.api('/orders', { method: 'POST', body: pending.body, headers: { 'Idempotency-Key': pending.key } });
      // Preserve any extra products added while a previous request was being retried.
      for (const bought of pending.body.items) {
        const index = state.cart.findIndex(l => l.id === bought.id && (l.size ?? null) === bought.size && (l.weight ?? null) === bought.weight && (l.type || 'stock') === bought.type);
        if (index >= 0) { state.cart[index].qty -= bought.qty; if (state.cart[index].qty <= 0) state.cart.splice(index, 1); }
      }
      savePending(null); local.promo = null;
      $("#coStep", root).hidden = true; $("#coDone", root).hidden = false;
      $("#coDoneText", root).textContent = result.order.number;
      $$("[data-href]", dlg).forEach(el => { el.href = SZ.href(el.dataset.href); el.onclick = () => dlg.close(); });
      saveCart();
    } catch (error) {
      if (error.uncertain && pending) errorBox.textContent = t('orderRetry');
      else { if (error.status && error.status !== 401) savePending(null); errorBox.textContent = auth.errorMessage(error); }
      lockCheckout(!!pending);
    } finally { sending = false; submit.disabled = false; }
  });

  onChange(render);
})();
