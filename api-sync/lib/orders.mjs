// Отправка заказов сайта в 1С (POST /v2/orders) — работает на сервере сайта, где хранятся пароль и токен.
// Сборка и проверка заказа — общий код с браузером: frontend/assets/js/orders.js.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { buildOrders, validateOrder, interpretResponse } = require("../../frontend/assets/js/orders.js");

export { buildOrders, validateOrder, interpretResponse };

/**
 * Отправляет заказы (обычно 1–2: из наличия и предзаказ) по очереди.
 * Возвращает [{ order_id, result }] — result как у interpretResponse.
 * При сбое сети/500 повторяет с тем же order_id (1С ответит 200 duplicate, если заказ уже принят).
 */
export async function sendOrders(client, orders, { retries = 2 } = {}) {
  const out = [];
  for (const order of orders) {
    const errors = validateOrder(order);
    if (errors.length) { out.push({ order_id: order.order_id, result: { ok: false, error: { code: "LOCAL_VALIDATION", message: errors.join("; ") } } }); continue; }
    let result;
    for (let attempt = 0; attempt <= retries; attempt++) {
      let status = 0, body = null;
      try { ({ status, body } = await client.postOrder(order)); } catch { status = 0; }
      result = interpretResponse(status, body);
      if (!result.retry) break;
    }
    out.push({ order_id: order.order_id, result });
  }
  return out;
}
