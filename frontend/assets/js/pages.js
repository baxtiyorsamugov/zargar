// SOFIZAR — информация для покупателей и контакты.
(() => {
  const { t, CONTACTS, extend, onRoute, toast, $, $$, onChange } = SZ;

  extend({
    uz: {
      infoSub: "Yetkazib berish, toʻlov va aloqa maʼlumotlari",
      deliveryCards: [["i-store", "Doʻkondan olib ketish", "Bepul", "Ertaga tayyor. Buyurtma 48 soat saqlanadi."], ["i-truck", "Kuryer, Toshkent", "30 000 soʻm", "1–2 kun ichida, qulay vaqtda."]],
      deliveryNote: "Viloyatlarga yetkazib berish tez orada.",
      paymentCards: [["i-cash", "Naqd pul", "Doʻkonda yoki kuryerga."], ["i-card", "Bank kartasi", "Uzcard, Humo, Visa — doʻkonda va kuryerda terminal orqali."], ["i-qr", "Onlayn toʻlov", "Tez orada: saytda karta yoki QR orqali."]],
      openMap: "Xaritada ochish", copyPhone: "Raqamni nusxalash", copied: "Raqam nusxalandi",
      faqs: [["Razmerimni bilmasam nima qilaman?", "Mahsulot sahifasidagi «Razmerni qanday bilish» jadvalidan foydalaning yoki doʻkonga keling — bepul oʻlchab beramiz."],
        ["Buyurtmani qancha vaqt saqlaysiz?", "Doʻkondan olib ketish uchun buyurtma 48 soat saqlanadi."],
        ["Saytda onlayn toʻlash mumkinmi?", "Hozircha toʻlov doʻkonda yoki kuryerga. Onlayn toʻlov tez orada qoʻshiladi."],
        ["Bonus ballar qanday ishlaydi?", "Har bir xariddan 1% ball qaytadi. Ballar bilan keyingi buyurtmaning 30% gacha toʻlash mumkin."],
        ["Sovgʻa qadoqlash bormi?", "Ha, har bir buyurtma bepul sovgʻa qutisida beriladi."]],
    },
    ru: {
      infoSub: "Доставка, оплата и контакты",
      deliveryCards: [["i-store", "Самовывоз из магазина", "Бесплатно", "Готово завтра. Заказ ждёт 48 часов."], ["i-truck", "Курьер по Ташкенту", "30 000 сум", "За 1–2 дня, в удобное время."]],
      deliveryNote: "Доставка в регионы — скоро.",
      paymentCards: [["i-cash", "Наличные", "В магазине или курьеру."], ["i-card", "Банковская карта", "Uzcard, Humo, Visa — через терминал в магазине и у курьера."], ["i-qr", "Онлайн-оплата", "Скоро: картой или по QR прямо на сайте."]],
      openMap: "Открыть на карте", copyPhone: "Скопировать номер", copied: "Номер скопирован",
      faqs: [["Не знаю свой размер — что делать?", "Откройте таблицу «Как узнать размер» на странице товара или приходите в магазин — измерим бесплатно."],
        ["Сколько хранится заказ?", "Заказ на самовывоз ждёт в магазине 48 часов."],
        ["Можно оплатить на сайте?", "Пока оплата в магазине или курьеру. Онлайн-оплата появится скоро."],
        ["Как работают бонусы?", "С каждой покупки возвращаем 1% баллами. Баллами можно оплатить до 30% следующего заказа."],
        ["Есть подарочная упаковка?", "Да, каждый заказ бесплатно упаковываем в подарочную коробку."]],
    },
    en: {
      infoSub: "Delivery, payment and contact details",
      deliveryCards: [["i-store", "Store pickup", "Free", "Ready tomorrow. We hold the order for 48 hours."], ["i-truck", "Courier in Tashkent", "30,000 UZS", "Within 1–2 days, at a time that suits you."]],
      deliveryNote: "Delivery to other regions is coming soon.",
      paymentCards: [["i-cash", "Cash", "In store or to the courier."], ["i-card", "Bank card", "Uzcard, Humo, Visa — by terminal in store and with the courier."], ["i-qr", "Online payment", "Coming soon: by card or QR on the website."]],
      openMap: "Open in maps", copyPhone: "Copy number", copied: "Number copied",
      faqs: [["I don't know my size. What should I do?", "Use the “How to find your size” table on the product page or visit our store for a free sizing."],
        ["How long do you hold an order?", "Pickup orders wait in the store for 48 hours."],
        ["Can I pay online?", "For now, pay in store or to the courier. Online payment is coming soon."],
        ["How do bonus points work?", "Get 1% back in points on every purchase. Points can cover up to 30% of your next order."],
        ["Do you offer gift wrapping?", "Yes, every order comes in a free gift box."]],
    },
  });

  /* ---------- Покупателям ---------- */
  const info = $('main[data-page="info"]');
  if (!info) return;
  onChange(() => {
    const card = ([ico, h, s, p]) => `<div class="info-card"><span class="choice-ico"><svg class="ico"><use href="#${ico}"/></svg></span><span><b>${h}</b>${p ? `<em>${s}</em><small>${p}</small>` : `<small>${s}</small>`}</span></div>`;
    $("#deliveryCards", info).innerHTML = t("deliveryCards").map(card).join("");
    $("#paymentCards", info).innerHTML = t("paymentCards").map(([i, h, s]) => card([i, h, s])).join("");
    const open = $$("#faqList details[open]", info).map((d) => d.dataset.i);
    $("#faqList", info).innerHTML = t("faqs").map(([q, a], i) => `<details class="acc" data-i="${i}" ${open.includes(String(i)) || (!open.length && i === 0) ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("");
  });
  const infoNav = $("#infoNav", info);
  $$("a[data-sec]", infoNav).forEach((a) => { a.href = "#" + a.dataset.sec; });
  const mark = (id) => $$("a[data-sec]", infoNav).forEach((a) => {
    const selected = a.dataset.sec === id;
    a.classList.toggle("is-current", selected);
    if (selected) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
  let scrollingTo = null;
  let scrollTimer = 0;
  infoNav.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-sec]");
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.dataset.sec);
    if (!target) return;
    event.preventDefault();
    scrollingTo = target.id;
    mark(scrollingTo);
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
    settleScroll();
  });
  function settleScroll() {
    if (!scrollingTo) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { scrollingTo = null; }, 180);
  }
  addEventListener("scroll", settleScroll, { passive: true });
  onRoute((r) => {
    if (SZ.pageOf(r) !== "info") return;
    const id = r === "info" ? "delivery" : r === "warranty" ? "stores" : r; mark(id);
    if (r === "warranty") document.getElementById("stores")?.scrollIntoView({ block: "start" });
  });
  // подсветка раздела при прокрутке
  const io = new IntersectionObserver((es) => {
    if (!scrollingTo) es.forEach((e) => e.isIntersecting && mark(e.target.id));
  }, { rootMargin: "-40% 0px -55% 0px" });
  $$(".info-sec", info).forEach((s) => io.observe(s));
  info.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy-phone]");
    const phone = CONTACTS[button?.dataset.copyPhone]?.tel;
    if (!phone) return;
    try { await navigator.clipboard.writeText(phone); toast(t("copied")); }
    catch { toast(phone); }
  });
})();
