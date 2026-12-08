/* SOFIZAR — админ-панель (этап 1): вход, заказы, проблемные заказы, печать бланка, сотрудники, журнал.
   Все права проверяет сервер; интерфейс только прячет то, что роли всё равно не разрешено. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------- тексты ----------
  const T = {
    ru: {
      loginTitle: "Вход для сотрудников", phone: "Телефон", password: "Пароль", smsCode: "Код из SMS", newPassword: "Новый пароль",
      firstLoginHint: "Первый вход: оставьте пароль пустым — придёт код по SMS, затем задайте свой пароль. Дальше — только номер и пароль.",
      newPasswordHint: "Минимум 10 символов. Его будете вводить при следующих входах.", next: "Получить код", enter: "Войти",
      orders: "Заказы", problems: "Проблемные заказы", staff: "Сотрудники", audit: "Журнал действий", logout: "Выйти",
      today: "Заказов сегодня", active: "В работе", problemsKpi: "Проблемных", search: "Номер заказа или телефон",
      allStatuses: "Все статусы", allReceive: "Доставка и самовывоз", showDeleted: "Удалённые", period: "Период",
      pAll: "Всё время", pToday: "Сегодня", p7: "7 дней", p30: "30 дней",
      number: "Номер", date: "Дата", customer: "Клиент", sum: "Сумма", receive: "Получение", status: "Статус", payment: "Оплата", items: "Товары",
      empty: "Заказов нет", loadMore: "Показать ещё", back: "← Назад к заказам",
      st: { new: "Принят", prep: "Готовится", ready: "Готов к выдаче", way: "В пути", done: "Завершён", cancelled: "Отменён", review: "На проверке" },
      rc: { pickup: "Самовывоз", courier: "Курьер" }, onDelivery: "При получении",
      pay: { unpaid: "Ожидается", paid: "Оплачено", declined: "Отклонено", on_delivery: "При получении" },
      stock: "В наличии", preorder: "Предзаказ (10 дней)", size: "Размер", weight: "Вес", qty: "Кол-во", price: "Цена", article: "Артикул",
      client: "Клиент", address: "Адрес", map: "Точка на карте", comment: "Комментарий", language: "Язык",
      paymentTitle: "Оплата", paySum: "Сумма", payCard: "Карта", payNote: "Онлайн-оплата ещё не подключена: оплата при получении. Статус оплаты меняет только банк.",
      history: "История заказа", parts: "Передача в 1С", sms: "SMS клиенту",
      h: { created: "Заказ оформлен", status: "Статус", printed: "Бланк распечатан", note: "Заметка", cancelled: "Отменён", deleted: "Удалён", restored: "Восстановлен", retry: "Повторная отправка", resolved: "Проблема решена" },
      print: "Печать бланка", cancel: "Отменить заказ", del: "Удалить", restore: "Восстановить", note: "Заметка", retry: "Повторить отправку", resolve: "Отметить решённым",
      reason: "Причина", reasonFor: { cancel: "Причина отмены (клиент получит SMS «отменён»)", delete: "Причина удаления (заказ останется в истории, его можно восстановить)", restore: "Комментарий", note: "Текст заметки", resolve: "Как решили", retry: "Комментарий" },
      ok: "Сохранено", confirm: "Подтвердить", close: "Отмена", deletedBanner: "Заказ удалён", by: "кто",
      problem: "Проблема", err: { BILLING_409: "1С: товара нет или не хватает", BILLING_400: "1С: заказ не принят (ошибка данных)", BILLING_422: "1С: заказ не принят", BILLING_RETRY: "1С недоступна, повторяем автоматически",
        SMS_REJECTED: "Eskiz отклонил SMS", SMS_UNCERTAIN: "Неизвестно, ушла ли SMS", SEND_INTERRUPTED: "Отправка SMS прервалась", SMS_UNAVAILABLE: "SMS-шлюз недоступен", review: "1С вернула заказ на проверку менеджеру" },
      missing: "Не хватает", submitted: "в 1С", notSubmitted: "ещё не отправлен", attempts: "попыток",
      smsState: { pending: "В очереди", sending: "Отправляется", sent: "Отправлена", failed: "Ошибка", uncertain: "Не уверены, что ушла" },
      staffAdd: "Добавить сотрудника", name: "Имя", role: "Роль", roles: { admin: "Администратор", operator: "Оператор заказов", content: "Контент-менеджер" },
      activeCol: "Доступ", on: "включён", off: "выключен", noPassword: "пароль не задан", edit: "Изменить", resetPass: "Сбросить пароль", disable: "Выключить доступ", enable: "Включить доступ",
      staffHint: "Первый вход сотрудника — по коду из SMS, он сам задаёт пароль. Дальше входит по номеру и паролю.",
      when: "Когда", who: "Кто", what: "Действие", target: "Объект",
      act: { login: "Вход", logout: "Выход", password_set: "Задал пароль", order_printed: "Печать бланка", order_note: "Заметка", order_cancelled: "Отмена заказа", order_deleted: "Удаление заказа", order_restored: "Восстановление заказа", order_retry: "Повтор отправки", order_resolved: "Проблема решена", staff_created: "Добавлен сотрудник", staff_updated: "Изменён сотрудник", staff_created_cli: "Добавлен сотрудник (сервер)", staff_reset_cli: "Сброс пароля (сервер)" },
      e: { LOGIN_INVALID: "Неверный номер или пароль", LOGIN_LOCKED: "Слишком много попыток. Попробуйте через 15 минут", CODE_INVALID: "Неверный код", CODE_EXPIRED: "Код истёк, запросите новый", PASSWORD_WEAK: "Пароль — минимум 10 символов",
        SMS_UNAVAILABLE: "SMS временно недоступны", RATE_LIMIT: "Подождите минуту и попробуйте снова", PHONE_INVALID: "Проверьте номер", FORBIDDEN: "Нет прав на это действие", REASON_REQUIRED: "Укажите причину",
        STAFF_EXISTS: "Сотрудник с этим номером уже есть", SELF_LOCKOUT: "Нельзя убрать доступ или роль администратора у самого себя", NETWORK: "Нет связи с сервером", default: "Ошибка. Попробуйте ещё раз" },
    },
    uz: {
      loginTitle: "Xodimlar uchun kirish", phone: "Telefon", password: "Parol", smsCode: "SMS kodi", newPassword: "Yangi parol",
      firstLoginHint: "Birinchi kirish: parolni boʻsh qoldiring — SMS kod keladi, soʻng oʻz parolingizni qoʻying. Keyin faqat raqam va parol.",
      newPasswordHint: "Kamida 10 ta belgi. Keyingi kirishlarda shuni kiritasiz.", next: "Kod olish", enter: "Kirish",
      orders: "Buyurtmalar", problems: "Muammoli buyurtmalar", staff: "Xodimlar", audit: "Amallar jurnali", logout: "Chiqish",
      today: "Bugungi buyurtmalar", active: "Jarayonda", problemsKpi: "Muammoli", search: "Buyurtma raqami yoki telefon",
      allStatuses: "Barcha holatlar", allReceive: "Yetkazish va olib ketish", showDeleted: "Oʻchirilganlar", period: "Davr",
      pAll: "Barcha vaqt", pToday: "Bugun", p7: "7 kun", p30: "30 kun",
      number: "Raqam", date: "Sana", customer: "Mijoz", sum: "Summa", receive: "Qabul qilish", status: "Holat", payment: "Toʻlov", items: "Mahsulotlar",
      empty: "Buyurtmalar yoʻq", loadMore: "Yana koʻrsatish", back: "← Buyurtmalarga qaytish",
      st: { new: "Qabul qilindi", prep: "Tayyorlanmoqda", ready: "Olib ketishga tayyor", way: "Yoʻlda", done: "Yakunlandi", cancelled: "Bekor qilindi", review: "Tekshiruvda" },
      rc: { pickup: "Doʻkondan olib ketish", courier: "Kuryer" }, onDelivery: "Qabul qilganda",
      pay: { unpaid: "Kutilmoqda", paid: "Toʻlandi", declined: "Rad etildi", on_delivery: "Qabul qilganda" },
      stock: "Mavjud", preorder: "Oldindan buyurtma (10 kun)", size: "Oʻlcham", weight: "Ogʻirlik", qty: "Soni", price: "Narx", article: "Artikul",
      client: "Mijoz", address: "Manzil", map: "Xaritadagi nuqta", comment: "Izoh", language: "Til",
      paymentTitle: "Toʻlov", paySum: "Summa", payCard: "Karta", payNote: "Onlayn toʻlov hali ulanmagan: toʻlov qabul qilganda. Toʻlov holatini faqat bank oʻzgartiradi.",
      history: "Buyurtma tarixi", parts: "1C ga yuborish", sms: "Mijozga SMS",
      h: { created: "Buyurtma berildi", status: "Holat", printed: "Varaqa chop etildi", note: "Eslatma", cancelled: "Bekor qilindi", deleted: "Oʻchirildi", restored: "Tiklandi", retry: "Qayta yuborish", resolved: "Muammo hal qilindi" },
      print: "Varaqani chop etish", cancel: "Buyurtmani bekor qilish", del: "Oʻchirish", restore: "Tiklash", note: "Eslatma", retry: "Qayta yuborish", resolve: "Hal qilingan deb belgilash",
      reason: "Sabab", reasonFor: { cancel: "Bekor qilish sababi (mijozga SMS boradi)", delete: "Oʻchirish sababi (buyurtma tarixda qoladi, tiklash mumkin)", restore: "Izoh", note: "Eslatma matni", resolve: "Qanday hal qilindi", retry: "Izoh" },
      ok: "Saqlandi", confirm: "Tasdiqlash", close: "Bekor", deletedBanner: "Buyurtma oʻchirilgan", by: "kim",
      problem: "Muammo", err: { BILLING_409: "1C: mahsulot yoʻq yoki yetmaydi", BILLING_400: "1C: buyurtma qabul qilinmadi (maʼlumot xatosi)", BILLING_422: "1C: buyurtma qabul qilinmadi", BILLING_RETRY: "1C ishlamayapti, avtomatik qayta urinamiz",
        SMS_REJECTED: "Eskiz SMSni rad etdi", SMS_UNCERTAIN: "SMS ketgani nomaʼlum", SEND_INTERRUPTED: "SMS yuborish uzildi", SMS_UNAVAILABLE: "SMS shlyuz ishlamayapti", review: "1C buyurtmani menejer tekshiruviga qaytardi" },
      missing: "Yetishmaydi", submitted: "1C da", notSubmitted: "hali yuborilmagan", attempts: "urinish",
      smsState: { pending: "Navbatda", sending: "Yuborilmoqda", sent: "Yuborildi", failed: "Xato", uncertain: "Ketgani nomaʼlum" },
      staffAdd: "Xodim qoʻshish", name: "Ism", role: "Rol", roles: { admin: "Administrator", operator: "Buyurtmalar operatori", content: "Kontent-menejer" },
      activeCol: "Kirish", on: "yoqilgan", off: "oʻchirilgan", noPassword: "parol qoʻyilmagan", edit: "Oʻzgartirish", resetPass: "Parolni tiklash", disable: "Kirishni oʻchirish", enable: "Kirishni yoqish",
      staffHint: "Xodim birinchi marta SMS kod bilan kirib, oʻz parolini qoʻyadi. Keyin raqam va parol bilan kiradi.",
      when: "Qachon", who: "Kim", what: "Amal", target: "Obyekt",
      act: { login: "Kirish", logout: "Chiqish", password_set: "Parol qoʻydi", order_printed: "Varaqa chop etildi", order_note: "Eslatma", order_cancelled: "Buyurtma bekor qilindi", order_deleted: "Buyurtma oʻchirildi", order_restored: "Buyurtma tiklandi", order_retry: "Qayta yuborish", order_resolved: "Muammo hal qilindi", staff_created: "Xodim qoʻshildi", staff_updated: "Xodim oʻzgartirildi", staff_created_cli: "Xodim qoʻshildi (server)", staff_reset_cli: "Parol tiklandi (server)" },
      e: { LOGIN_INVALID: "Raqam yoki parol notoʻgʻri", LOGIN_LOCKED: "Urinishlar juda koʻp. 15 daqiqadan soʻng urinib koʻring", CODE_INVALID: "Kod notoʻgʻri", CODE_EXPIRED: "Kod eskirdi, yangisini oling", PASSWORD_WEAK: "Parol kamida 10 ta belgi",
        SMS_UNAVAILABLE: "SMS vaqtincha ishlamayapti", RATE_LIMIT: "Bir daqiqa kutib, qayta urinib koʻring", PHONE_INVALID: "Raqamni tekshiring", FORBIDDEN: "Bu amal uchun huquq yoʻq", REASON_REQUIRED: "Sababni kiriting",
        STAFF_EXISTS: "Bu raqamli xodim allaqachon bor", SELF_LOCKOUT: "Oʻzingizdan administrator huquqini olib boʻlmaydi", NETWORK: "Server bilan aloqa yoʻq", default: "Xato. Qayta urinib koʻring" },
    },
  };
  let lang = (() => { try { return localStorage.getItem("sz-admin-lang") || "ru"; } catch { return "ru"; } })();
  const t = (k) => k.split(".").reduce((o, p) => o?.[p], T[lang]) ?? k;
  const errText = code => T[lang].e[code] || T[lang].e.default;

  // ---------- форматирование ----------
  const money = n => new Intl.NumberFormat("ru-RU").format(Math.round(n)) + (lang === "uz" ? " soʻm" : " сум");
  const dt = s => new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(s * 1000));
  const tag = (cls, text) => `<span class="tag ${esc(cls)}">${esc(text)}</span>`;
  const phoneFmt = p => String(p || "").replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, "+998 $1 $2 $3 $4");

  // ---------- API ----------
  let csrf = "", me = null;
  async function api(path, body, method) {
    let res;
    try {
      res = await fetch("/api/admin" + path, { method: method || (body === undefined ? "GET" : "POST"), credentials: "same-origin", cache: "no-store",
        headers: { "X-SZ-Request": "1", ...(csrf ? { "X-CSRF-Token": csrf } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    } catch { throw Object.assign(new Error("NETWORK"), { code: "NETWORK" }); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !path.startsWith("/login") && !path.startsWith("/verify")) { showLogin(); throw Object.assign(new Error("AUTH"), { code: "AUTH_REQUIRED" }); }
    if (!res.ok) throw Object.assign(new Error(data.error?.code || "default"), { code: data.error?.code || "default" });
    if (data.csrf) csrf = data.csrf;
    return data;
  }
  function toast(text) {
    const el = document.createElement("div"); el.className = "toast"; el.textContent = text; document.body.append(el);
    setTimeout(() => el.remove(), 2600);
  }

  // ---------- язык ----------
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-t]").forEach(el => { el.textContent = t(el.dataset.t); });
    $$(".lang-switch button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
    $("#lSubmit").textContent = t("enter");
  }
  $$(".lang-switch button").forEach(b => b.addEventListener("click", () => {
    lang = b.dataset.lang; try { localStorage.setItem("sz-admin-lang", lang); } catch {}
    applyLang(); if (me) route();
  }));

  // ---------- вход ----------
  let stage = "phone", challenge = null;
  function showLogin() {
    me = null; csrf = ""; $("#app").hidden = true; $("#login").hidden = false;
    stage = "phone"; $("#stepPhone").hidden = false; $("#stepCode").hidden = true; $("#lError").textContent = ""; applyLang();
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#lSubmit"); btn.disabled = true; $("#lError").textContent = "";
    try {
      if (stage === "phone") {
        const r = await api("/login", { phone: $("#lPhone").value, password: $("#lPass").value || undefined });
        if (r.staff) { $("#lPass").value = ""; return start(r.staff); } // вход по паролю — сразу
        challenge = r; stage = "code";
        $("#stepPhone").hidden = true; $("#stepCode").hidden = false;
        $("#lNewWrap").hidden = $("#lNewHint").hidden = !r.setPassword; $("#lNew").required = !!r.setPassword;
        $("#lCode").value = ""; $("#lCode").focus();
      } else {
        const r = await api("/verify", { challengeId: challenge.challengeId, code: $("#lCode").value.trim(), newPassword: challenge.setPassword ? $("#lNew").value : undefined });
        $("#lPass").value = $("#lNew").value = ""; start(r.staff);
      }
    } catch (err) {
      $("#lError").textContent = errText(err.code);
      if (err.code === "CODE_EXPIRED") { stage = "phone"; $("#stepPhone").hidden = false; $("#stepCode").hidden = true; }
    } finally { btn.disabled = false; applyLang(); }
  });
  $("#logout").addEventListener("click", async () => { try { await api("/logout", {}); } catch {} showLogin(); });

  function start(staff) {
    me = staff; $("#login").hidden = true; $("#app").hidden = false;
    $("#me").innerHTML = `<b>${esc(staff.name)}</b>${esc(t("roles." + staff.role))}`;
    $$("[data-role]").forEach(a => { a.hidden = staff.role !== a.dataset.role; });
    applyLang();
    if (!location.hash || (staff.role !== "admin" && /^#(staff|audit)/.test(location.hash))) location.hash = "#orders"; else route();
    refreshSummary();
  }

  // ---------- маршруты ----------
  const main = () => $("#main");
  window.addEventListener("hashchange", () => me && route());
  function route() {
    const h = location.hash.slice(1) || "orders", [name, arg] = h.split("/");
    $$("#nav a").forEach(a => a.classList.toggle("on", a.dataset.route === (name === "order" ? lastList : name)));
    if (name === "order" && arg) return viewOrder(arg);
    if (name === "staff" && me.role === "admin") return viewStaff();
    if (name === "audit" && me.role === "admin") return viewAudit();
    if (me.role === "content") { main().innerHTML = `<div class="empty">${esc(t("roles.content"))}: ${lang === "uz" ? "bannerlar boʻlimi 2-bosqichda" : "раздел баннеров — на этапе 2"}</div>`; return; }
    lastList = name === "problems" ? "problems" : "orders";
    return viewOrders(lastList === "problems");
  }
  let lastList = "orders";

  async function refreshSummary() {
    if (me?.role === "content") return;
    try {
      const s = await api("/summary"); summary = s;
      const b = $("#problemCount"); b.hidden = !s.problems; b.textContent = s.problems;
      const k = $("#kpis"); if (k) k.innerHTML = kpis(s);
    } catch {}
  }
  let summary = null;
  const kpis = s => s ? `<div class="kpi"><b>${s.today}</b><span>${esc(t("today"))}</span></div><div class="kpi"><b>${s.active}</b><span>${esc(t("active"))}</span></div><div class="kpi ${s.problems ? "bad" : ""}"><b>${s.problems}</b><span>${esc(t("problemsKpi"))}</span></div>` : "";

  // ---------- список заказов ----------
  const filters = { q: "", status: "", receive: "", period: "", deleted: false };
  async function viewOrders(problemsOnly) {
    main().innerHTML = `
      <div class="head"><div><h1>${esc(t(problemsOnly ? "problems" : "orders"))}</h1></div></div>
      ${problemsOnly ? "" : `<div class="kpis" id="kpis">${kpis(summary)}</div>`}
      <form class="filters" id="filters" role="search">
        <input type="search" name="q" placeholder="${esc(t("search"))}" value="${esc(filters.q)}">
        ${problemsOnly ? "" : `<select name="status"><option value="">${esc(t("allStatuses"))}</option>${Object.entries(T[lang].st).map(([k, v]) => `<option value="${k}" ${filters.status === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`}
        <select name="receive"><option value="">${esc(t("allReceive"))}</option>${Object.entries(T[lang].rc).map(([k, v]) => `<option value="${k}" ${filters.receive === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
        <select name="period">${[["", "pAll"], ["today", "pToday"], ["7", "p7"], ["30", "p30"]].map(([v, k]) => `<option value="${v}" ${filters.period === v ? "selected" : ""}>${esc(t(k))}</option>`).join("")}</select>
        ${problemsOnly || me.role !== "admin" ? "" : `<label style="display:flex;align-items:center;gap:6px;font-weight:600"><input type="checkbox" name="deleted" style="width:auto" ${filters.deleted ? "checked" : ""}>${esc(t("showDeleted"))}</label>`}
      </form>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("number"))}</th><th>${esc(t("date"))}</th><th>${esc(t("customer"))}</th><th class="hide-m">${esc(t("receive"))}</th><th>${esc(t("status"))}</th><th class="hide-m">${esc(t("payment"))}</th><th class="num">${esc(t("sum"))}</th></tr></thead><tbody id="rows"></tbody></table>
      <div class="more" id="more" hidden><button class="btn" type="button">${esc(t("loadMore"))}</button></div></div>`;
    const form = $("#filters");
    let timer;
    form.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => {
      const fd = new FormData(form);
      Object.assign(filters, { q: fd.get("q") || "", status: fd.get("status") || "", receive: fd.get("receive") || "", period: fd.get("period") || "", deleted: !!fd.get("deleted") });
      load(0, true);
    }, 250); });
    form.addEventListener("submit", e => e.preventDefault());
    $("#more button").addEventListener("click", () => load(page + 1, false));
    let page = 0;
    async function load(p, reset) {
      const q = new URLSearchParams({ page: p });
      if (filters.q) q.set("q", filters.q);
      if (filters.status && !problemsOnly) q.set("status", filters.status);
      if (filters.receive) q.set("receive", filters.receive);
      if (filters.deleted && !problemsOnly) q.set("deleted", "1");
      if (problemsOnly) q.set("problem", "1");
      const now = Math.floor(Date.now() / 1000);
      if (filters.period === "today") q.set("from", now - (now + 5 * 3600) % 86400);
      else if (filters.period) q.set("from", now - Number(filters.period) * 86400);
      try {
        const r = await api("/orders?" + q);
        page = p;
        const html = r.orders.map(o => `<tr data-id="${esc(o.id)}" class="${o.deleted ? "deleted" : ""}" tabindex="0">
          <td><b>${esc(o.number)}</b>${o.problem ? " " + tag("problem", "!") : ""}<div class="small muted">${o.count} ${lang === "uz" ? "dona" : "шт."}${o.preorder ? " · " + esc(t("preorder")) : ""}</div></td>
          <td>${esc(dt(o.createdAt))}</td>
          <td>${esc(o.customer.name)}<div class="small muted">${esc(phoneFmt(o.customer.phone))}</div></td>
          <td class="hide-m">${esc(t("rc." + o.receive))}</td>
          <td>${tag(o.status, t("st." + o.status))}</td>
          <td class="hide-m">${tag(o.payment.status, t("pay." + o.payment.status))}</td>
          <td class="num">${esc(money(o.total))}</td></tr>`).join("");
        const tbody = $("#rows"); if (!tbody) return;
        if (reset) tbody.innerHTML = html || `<tr><td colspan="7" class="empty">${esc(t("empty"))}</td></tr>`; else tbody.insertAdjacentHTML("beforeend", html);
        $("#more").hidden = !r.more;
        $$("#rows tr[data-id]").forEach(tr => { tr.onclick = () => { location.hash = "#order/" + tr.dataset.id; }; tr.onkeydown = e => { if (e.key === "Enter") tr.onclick(); }; });
      } catch (err) { if (err.code !== "AUTH_REQUIRED") $("#rows").innerHTML = `<tr><td colspan="7" class="empty">${esc(errText(err.code))}</td></tr>`; }
    }
    load(0, true); refreshSummary();
  }

  // ---------- карточка заказа ----------
  async function viewOrder(id) {
    main().innerHTML = `<div class="empty">…</div>`;
    let d;
    try { d = await api("/orders/" + encodeURIComponent(id)); }
    catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<a class="back" href="#${lastList}">${esc(t("back"))}</a><div class="empty">${esc(errText(err.code))}</div>`; return; }
    const o = d.order, isAdmin = me.role === "admin";
    const errors = [];
    if (o.status === "review") errors.push(t("err.review"));
    d.parts.forEach(p => { if (p.error) errors.push(`${p.id}: ${T[lang].err[p.error] || p.error}${p.missing?.length ? ` — ${t("missing")}: ${p.missing.map(m => `${m.name}${m.size ? ", " + t("size") + " " + m.size : ""}${m.weight ? ", " + m.weight + " г" : ""}`).join("; ")}` : ""}`); });
    d.sms.filter(s => s.state === "failed" || s.state === "uncertain").forEach(s => errors.push(`SMS: ${T[lang].err[s.error] || t("smsState." + s.state)}`));
    const deliv = o.delivery || {}, mapLink = (deliv.comment || "").match(/https:\/\/yandex\.uz\/maps\/\S+/)?.[0];
    const pay = d.parts[0]?.payment || {};
    main().innerHTML = `
      <a class="back" href="#${lastList}">${esc(t("back"))}</a>
      <div class="head"><div><h1>${esc(o.number)}</h1><div class="muted">${esc(dt(o.createdAt))} · ${tag(o.status, t("st." + o.status))}</div></div>
        <div class="actions">
          <button class="btn primary" data-act="print">${esc(t("print"))}</button>
          ${isAdmin ? `<button class="btn" data-act="note">${esc(t("note"))}</button>
            ${o.status !== "cancelled" && !o.deletedAt ? `<button class="btn danger" data-act="cancel">${esc(t("cancel"))}</button>` : ""}
            ${o.deletedAt ? `<button class="btn" data-act="restore">${esc(t("restore"))}</button>` : `<button class="btn danger" data-act="delete">${esc(t("del"))}</button>`}` : ""}
        </div></div>
      ${o.deletedAt ? `<div class="alert"><b>${esc(t("deletedBanner"))}</b> · ${esc(dt(o.deletedAt))} · ${esc(o.deleteReason || "")}</div>` : ""}
      ${errors.length && o.problem ? `<div class="alert"><b>${esc(t("problem"))}</b><ul style="margin:6px 0">${errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul>
        ${isAdmin ? `<div class="actions"><button class="btn" data-act="retry">${esc(t("retry"))}</button><button class="btn" data-act="resolve">${esc(t("resolve"))}</button></div>` : ""}</div>` : ""}
      <div class="grid2">
        <div>
          <div class="table-wrap" style="margin-bottom:14px"><table class="items"><thead><tr><th></th><th>${esc(t("items"))}</th><th>${esc(t("size"))}</th><th>${esc(t("weight"))}</th><th class="num">${esc(t("qty"))}</th><th class="num">${esc(t("price"))}</th></tr></thead><tbody>
            ${o.items.map(i => `<tr style="cursor:default"><td><img src="../${esc(i.image)}" alt="" loading="lazy"></td><td><b>${esc(i.name)}</b><div class="small muted">${esc(t("article"))}: ${esc(i.article)} · ${esc(t(i.type === "preorder" ? "preorder" : "stock"))}</div></td>
              <td>${esc(i.size ?? "—")}</td><td>${i.weight ? esc(i.weight) + " г" : "—"}</td><td class="num">${i.qty}</td><td class="num">${esc(money(i.price * i.qty))}</td></tr>`).join("")}
            <tr style="cursor:default"><td colspan="5" class="num"><b>${esc(t("sum"))}</b></td><td class="num"><b>${esc(money(o.total))}</b></td></tr></tbody></table></div>
          <div class="panel"><h2>${esc(t("history"))}</h2><ol class="timeline">${d.history.map(h => `<li><time>${esc(dt(h.at))}</time><div><b>${esc(t("h." + h.kind))}</b>${h.kind === "status" ? ": " + esc(t("st." + h.detail.from)) + " → " + esc(t("st." + h.detail.to)) : ""}${h.detail.reason || h.detail.text ? " — " + esc(h.detail.reason || h.detail.text) : ""}${h.staff ? `<div class="small muted">${esc(h.staff)}</div>` : ""}</div></li>`).join("")}</ol></div>
        </div>
        <div>
          <div class="panel"><h2>${esc(t("client"))}</h2><dl class="kv">
            <dt>${esc(t("customer"))}</dt><dd>${esc(o.customer.name)}</dd>
            <dt>${esc(t("phone"))}</dt><dd><a href="tel:${esc(o.customer.phone)}">${esc(phoneFmt(o.customer.phone))}</a></dd>
            <dt>${esc(t("receive"))}</dt><dd>${esc(t("rc." + o.receive))}</dd>
            ${deliv.address ? `<dt>${esc(t("address"))}</dt><dd>${esc(deliv.address)}</dd>` : ""}
            ${mapLink ? `<dt>${esc(t("map"))}</dt><dd><a href="${esc(mapLink)}" target="_blank" rel="noopener">Yandex</a></dd>` : ""}
            ${o.comment ? `<dt>${esc(t("comment"))}</dt><dd>${esc(o.comment)}</dd>` : ""}
            <dt>${esc(t("language"))}</dt><dd>${esc(String(o.language || "").toUpperCase())}</dd></dl></div>
          <div class="panel"><h2>${esc(t("paymentTitle"))}</h2><dl class="kv">
            <dt>${esc(t("status"))}</dt><dd>${tag(o.payment.status, t("pay." + o.payment.status))}</dd>
            <dt>${esc(t("paySum"))}</dt><dd>${esc(money(o.total))}</dd>
            <dt>${esc(t("payCard"))}</dt><dd>${pay.card_last4 ? "•••• " + esc(pay.card_last4) : "—"}</dd></dl>
            <p class="hint" style="margin-top:8px">${esc(t("payNote"))}</p></div>
          <div class="panel"><h2>${esc(t("parts"))}</h2>${d.parts.map(p => `<div style="margin-bottom:6px"><b>${esc(p.id)}</b> ${tag(p.status, t("st." + p.status))}<div class="small muted">${esc(p.submitted ? t("submitted") : t("notSubmitted"))}${p.attempts ? ` · ${p.attempts} ${esc(t("attempts"))}` : ""}</div></div>`).join("")}</div>
          <div class="panel"><h2>${esc(t("sms"))}</h2>${d.sms.map(s => `<div style="margin-bottom:6px">${tag(s.state, t("smsState." + s.state))} <span class="small muted">${esc(dt(s.sentAt || s.createdAt))}</span></div>`).join("") || "—"}</div>
        </div>
      </div>`;
    $$("[data-act]", main()).forEach(b => b.addEventListener("click", () => act(b.dataset.act, d)));
  }

  function ask(action) {
    return new Promise(resolve => {
      const dlg = document.createElement("dialog");
      const required = ["cancel", "delete", "note"].includes(action);
      dlg.innerHTML = `<form method="dialog"><h2>${esc(t(action === "delete" ? "del" : action))}</h2>
        <label>${esc(t("reasonFor." + action))}<textarea rows="3" maxlength="500" ${required ? "required" : ""}></textarea></label>
        <div class="row"><button class="btn" value="cancel" formnovalidate>${esc(t("close"))}</button><button class="btn ${["cancel", "delete"].includes(action) ? "danger" : "primary"}" value="ok">${esc(t("confirm"))}</button></div></form>`;
      document.body.append(dlg);
      dlg.addEventListener("close", () => { const v = dlg.returnValue === "ok" ? dlg.querySelector("textarea").value.trim() : null; dlg.remove(); resolve(v); });
      dlg.showModal();
    });
  }
  async function act(action, d) {
    if (action === "print") return printSheet(d);
    const reason = await ask(action);
    if (reason === null) return;
    try { await api(`/orders/${d.order.id}/action`, { action, reason }); toast(t("ok")); refreshSummary(); viewOrder(d.order.id); }
    catch (err) { if (err.code !== "AUTH_REQUIRED") toast(errText(err.code)); }
  }

  // ---------- бланк для печати ----------
  function printSheet(d) {
    const o = d.order, deliv = o.delivery || {};
    $("#printSheet").innerHTML = `
      <div class="ps-head"><div><img class="logo" src="../assets/img/sofizar/wordmark.webp" alt="SOFIZAR"><p class="ps-title">${esc(lang === "uz" ? "Buyurtma varaqasi" : "Бланк заказа")} ${esc(o.number)}</p>
        <div>${esc(dt(o.createdAt))} · ${esc(t("st." + o.status))}</div></div>
        <div style="text-align:right"><b>${esc(o.customer.name)}</b><br>${esc(phoneFmt(o.customer.phone))}<br>${esc(t("rc." + o.receive))}${deliv.address ? "<br>" + esc(deliv.address) : ""}</div></div>
      <table><thead><tr><th>№</th><th>${esc(t("items"))}</th><th>${esc(t("article"))}</th><th>${esc(t("size"))}</th><th>${esc(t("weight"))}</th><th>585</th><th>${esc(t("qty"))}</th><th>${esc(t("price"))}</th></tr></thead><tbody>
        ${o.items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.name)}${i.type === "preorder" ? " (" + esc(t("preorder")) + ")" : ""}</td><td>${esc(i.article)}</td><td>${esc(i.size ?? "—")}</td><td>${i.weight ? esc(i.weight) + " г" : "—"}</td><td>✓</td><td>${i.qty}</td><td>${esc(money(i.price * i.qty))}</td></tr>`).join("")}
      </tbody></table>
      <div class="ps-total">${esc(t("sum"))}: ${esc(money(o.total))} · ${esc(t("payment"))}: ${esc(t("pay." + o.payment.status))}</div>
      ${o.comment ? `<p><b>${esc(t("comment"))}:</b> ${esc(o.comment)}</p>` : ""}
      <div class="ps-sign"><div>${lang === "uz" ? "Topshirdi" : "Выдал"}</div><div>${lang === "uz" ? "Qabul qildi" : "Получил"}</div></div>`;
    api(`/orders/${o.id}/action`, { action: "printed" }).catch(() => {});
    window.print();
  }

  // ---------- сотрудники ----------
  async function viewStaff() {
    main().innerHTML = `<div class="empty">…</div>`;
    let r; try { r = await api("/staff"); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    main().innerHTML = `<div class="head"><div><h1>${esc(t("staff"))}</h1><p class="hint">${esc(t("staffHint"))}</p></div><button class="btn primary" id="addStaff">${esc(t("staffAdd"))}</button></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("name"))}</th><th>${esc(t("phone"))}</th><th>${esc(t("role"))}</th><th>${esc(t("activeCol"))}</th></tr></thead><tbody>
      ${r.staff.map(s => `<tr data-id="${esc(s.id)}" tabindex="0"><td><b>${esc(s.name)}</b>${s.hasPassword ? "" : `<div class="small muted">${esc(t("noPassword"))}</div>`}</td><td>${esc(phoneFmt(s.phone))}</td><td>${esc(t("roles." + s.role))}</td><td>${tag(s.active ? "done" : "cancelled", t(s.active ? "on" : "off"))}</td></tr>`).join("")}
      </tbody></table></div>`;
    $("#addStaff").onclick = () => staffDialog(null);
    $$("tr[data-id]", main()).forEach(tr => { tr.onclick = () => staffDialog(r.staff.find(s => s.id === tr.dataset.id)); });
  }
  function staffDialog(s) {
    const dlg = document.createElement("dialog");
    dlg.innerHTML = `<form method="dialog"><h2>${esc(s ? t("edit") : t("staffAdd"))}</h2>
      <label>${esc(t("name"))}<input name="name" maxlength="80" required value="${esc(s?.name || "")}"></label>
      <label>${esc(t("phone"))}<input name="phone" type="tel" required ${s ? "disabled" : ""} value="${esc(s ? phoneFmt(s.phone) : "")}" placeholder="+998 90 123 45 67"></label>
      <label>${esc(t("role"))}<select name="role">${Object.entries(T[lang].roles).map(([k, v]) => `<option value="${k}" ${(s?.role || "operator") === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
      ${s ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="active" style="width:auto" ${s.active ? "checked" : ""}>${esc(t("activeCol"))}: ${esc(t("on"))}</label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="reset" style="width:auto">${esc(t("resetPass"))}</label>` : ""}
      <p class="error" role="alert"></p>
      <div class="row"><button class="btn" value="cancel" formnovalidate>${esc(t("close"))}</button><button class="btn primary" value="ok">${esc(t("confirm"))}</button></div></form>`;
    document.body.append(dlg);
    const form = dlg.querySelector("form");
    form.addEventListener("submit", async (e) => {
      if (e.submitter?.value !== "ok") return;
      e.preventDefault();
      const fd = new FormData(form);
      try {
        if (s) await api("/staff/" + s.id, { name: fd.get("name"), role: fd.get("role"), active: !!fd.get("active"), resetPassword: !!fd.get("reset") }, "PUT");
        else await api("/staff", { name: fd.get("name"), phone: fd.get("phone"), role: fd.get("role") });
        dlg.close(); toast(t("ok")); viewStaff();
      } catch (err) { form.querySelector(".error").textContent = errText(err.code); }
    });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  // ---------- журнал ----------
  async function viewAudit() {
    main().innerHTML = `<div class="empty">…</div>`;
    let r; try { r = await api("/audit"); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    main().innerHTML = `<div class="head"><h1>${esc(t("audit"))}</h1></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("when"))}</th><th>${esc(t("who"))}</th><th>${esc(t("what"))}</th><th>${esc(t("target"))}</th></tr></thead><tbody>
      ${r.entries.map(e => `<tr style="cursor:default"><td>${esc(dt(e.at))}</td><td>${esc(e.staff || "—")}</td><td>${esc(t("act." + e.action))}${e.detail.reason || e.detail.text ? `<div class="small muted">${esc(e.detail.reason || e.detail.text)}</div>` : ""}</td><td class="small">${esc(e.target.replace(/^order:/, "").replace(/^staff:.*/, e.detail.name || ""))}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">—</td></tr>`}
      </tbody></table></div>`;
  }

  // ---------- старт ----------
  (async () => {
    applyLang();
    try { const r = await fetch("/api/admin/me", { credentials: "same-origin", cache: "no-store" }); if (r.ok) { const d = await r.json(); csrf = d.csrf; return start(d.staff); } } catch {}
    showLogin();
  })();
  setInterval(() => { if (me && !document.hidden) { refreshSummary(); if (/^#?(orders|problems)?$/.test(location.hash) && !document.activeElement?.matches("input, select, textarea") && !document.querySelector("dialog[open]")) route(); } }, 60000);
})();
