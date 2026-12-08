// SOFIZAR — заказы для API 1С v2 (POST /v2/orders). Общий код для браузера (SZOrders) и сервера (require).
// Корзина → один или два заказа: «из наличия» (stock) и «предзаказ» (preorder) — 1С принимает их только раздельно.
// Сам запрос в 1С делает сервер сайта (пароль и токен в браузер не попадают): см. api-sync/lib/orders.mjs.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SZOrders = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // суммы — в тийинах (целые), чтобы не ловить ошибки float
  const toTiyin = (n) => Math.round(Number(n) * 100);
  const fromTiyin = (n) => n / 100;

  // номер заказа на сайте: латиница, цифры, «-», «_», «.», до 50 символов; суффикс S/P — тип заказа
  function orderId(base, type) {
    const clean = String(base).replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 46);
    return `${clean}-${type === "preorder" ? "P" : "S"}`;
  }

  /**
   * lines: [{ item_id, size_id, size, weight, quantity, price, type, sizeFromComment }]
   *   type — "stock" | "preorder"; для stock обязателен weight из /v2/stock; price — цена одного изделия.
   * info: { id, customer: {name, phone, email}, delivery: {method, address, comment}, payment: {method, status, transaction_id}, comment }
   * Возвращает массив заказов в формате API v2 (1 или 2 штуки).
   */
  function buildOrders(lines, info) {
    const groups = { stock: [], preorder: [] };
    for (const l of lines) {
      const type = l.type === "preorder" ? "preorder" : "stock";
      // одна позиция — один раз: одинаковые складываем в quantity
      const key = [l.item_id, l.size_id || "", type === "stock" ? Number(l.weight) : ""].join("|");
      const same = groups[type].find((x) => x.key === key);
      if (same) { same.quantity += l.quantity; continue; }
      groups[type].push({ key, item_id: l.item_id, size_id: l.size_id || "", weight: l.weight, quantity: l.quantity, price: l.price,
        size: l.size, sizeFromComment: !!l.sizeFromComment, sizeFromRange: !!l.sizeFromRange });
    }

    return ["stock", "preorder"].filter((type) => groups[type].length).map((type) => {
      const items = groups[type].map((x) => {
        // размер из размерного ряда, которого нет в /v2/stock (только предзаказ): числом size вместо size_id
        const item = { item_id: x.item_id, ...(!x.size_id && x.sizeFromRange && x.size != null ? { size: Number(x.size) } : { size_id: x.size_id }), quantity: x.quantity, price: fromTiyin(toTiyin(x.price)) };
        if (type === "stock") item.weight = Number(x.weight); // вес — ровно как пришёл из /v2/stock
        return item;
      });
      // кольцо без размеров в 1С: размер передаём комментарием (size_id пустой) — согласовать с командой 1С
      const sizeNotes = groups[type].filter((x) => x.sizeFromComment && x.size != null).map((x) => `${x.item_id.slice(0, 8)}…: размер ${x.size}`);
      const comment = [info.comment, type === "preorder" ? "Под заказ" : "", ...sizeNotes].filter(Boolean).join("; ").slice(0, 1000);
      const order = {
        order_id: orderId(info.id, type),
        order_type: type,
        currency: "UZS",
        total: fromTiyin(items.reduce((n, i) => n + toTiyin(i.price) * i.quantity, 0)),
        customer: info.customer,
        items,
      };
      if (info.delivery) order.delivery = info.delivery;
      if (info.payment) order.payment = info.payment;
      if (comment) order.comment = comment;
      return order;
    });
  }

  // Проверка заказа до отправки — те же правила, что в документе 1С (раздел «Создание заказа»)
  function validateOrder(o) {
    const err = [];
    if (!/^[A-Za-z0-9_.-]{1,50}$/.test(o.order_id || "")) err.push("order_id: латиница, цифры, - _ . до 50 символов");
    if (!["stock", "preorder"].includes(o.order_type)) err.push("order_type: stock или preorder");
    if (o.currency !== "UZS") err.push("currency: только UZS");
    if (!o.customer || !o.customer.name || !o.customer.phone) err.push("customer.name и customer.phone обязательны");
    if (o.customer && String(o.customer.name || "").length > 150) err.push("customer.name: до 150 символов");
    if (o.delivery && !["pickup", "courier"].includes(o.delivery.method)) err.push("delivery.method: pickup или courier");
    if (o.payment && !["cash", "card", "online"].includes(o.payment.method)) err.push("payment.method: cash, card или online");
    if (!Array.isArray(o.items) || o.items.length < 1 || o.items.length > 100) err.push("items: от 1 до 100 позиций");
    (o.items || []).forEach((i, n) => {
      if (!i.item_id) err.push(`items[${n}]: нет item_id`);
      if (!(Number.isInteger(i.quantity) && i.quantity >= 1 && i.quantity <= 1000)) err.push(`items[${n}]: quantity 1–1000`);
      if (!(i.price > 0)) err.push(`items[${n}]: price > 0`);
      if (o.order_type === "stock" && !(i.weight > 0)) err.push(`items[${n}]: в заказе из наличия нужен weight`);
      if (o.order_type === "preorder" && "weight" in i) err.push(`items[${n}]: в предзаказе weight не передаётся`);
    });
    const sum = (o.items || []).reduce((n, i) => n + toTiyin(i.price) * i.quantity, 0);
    if (toTiyin(o.total) !== sum) err.push("total не равен сумме price × quantity");
    return err;
  }

  /**
   * Разбор ответа 1С на создание заказа → что показать покупателю.
   * { ok, duplicate, status } | { ok:false, retry:true } | { ok:false, items:[{ index, reason, price, available, action }] }
   */
  function interpretResponse(httpStatus, body) {
    if (httpStatus === 201 || httpStatus === 200) return { ok: true, duplicate: httpStatus === 200 || !!(body && body.duplicate), status: body };
    if (httpStatus === 409 && body && body.error && body.error.code === "ITEMS_UNAVAILABLE") {
      const ACTIONS = { not_found: "remove", not_published: "remove", no_price: "remove", out_of_stock: "reduce", price_changed: "reprice" };
      return { ok: false, items: (body.error.items || []).map((i) => ({ ...i, action: ACTIONS[i.reason] || "remove" })) };
    }
    // 500/503/сеть — повторить с тем же order_id: 1С не создаст второй заказ
    if (httpStatus >= 500 || httpStatus === 0) return { ok: false, retry: true };
    return { ok: false, error: (body && body.error) || { code: "HTTP_" + httpStatus } };
  }

  return { buildOrders, validateOrder, interpretResponse, orderId, toTiyin };
});
