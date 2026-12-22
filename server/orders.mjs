import { fail, hash, textField, rate } from './security.mjs';
import { orderMessage } from './sms.mjs';
import { hiddenAmong } from './products.mjs';
import { vipCatalog } from './vip.mjs';
import { newOrderText } from './notify.mjs';
const CATEGORIES = new Set(['rings', 'earrings', 'bracelets', 'chains', 'pendants']);
const METALS = new Set(['yellow', 'rose', 'white']);
export const STATUSES = ['new', 'prep', 'ready', 'way', 'done', 'cancelled', 'review'];
export function orderNumber(id, now) {
  // Eskiz service templates recognize the changing number as %d. Keep 48 random bits,
  // represented as decimal digits, while the private database ID remains the full UUID.
  const suffix = Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16).toString(10).padStart(15, '0');
  return 'SZ-' + new Date(now * 1000).toISOString().slice(2, 10).replaceAll('-', '') + '-' + suffix;
}
// Неоплаченный заказ ждёт онлайн-оплату 30 минут, потом отменяется (jobs.mjs → expireUnpaid)
export const PAY_WINDOW = 1800;
export const paymentsEnabled = env => env.PAYMENTS_ENABLED === '1';
const rank = { new: 0, prep: 1, ready: 2, way: 3, done: 4 };
let catalogCache;
// Размерный ряд товара из 1С (size_min…size_max в /v2/products): размеры, на которые изделие можно заказать,
// шаг 0,5 (18, 18.5, …). От наличия не зависит; что есть в наличии — в sizes (из /v2/stock).
export function rangeSizes(range) {
  if (!Array.isArray(range) || range.length !== 2) return [];
  const [min, max] = range.map(Number);
  if (!(min > 0) || !(max >= min) || max - min > 30) return [];
  return Array.from({ length: Math.floor((max - min) * 2 + 1e-9) + 1 }, (_, i) => Math.round((min + i / 2) * 100) / 100);
}
async function catalog(request, env) {
  if (catalogCache?.until > Date.now()) return catalogCache.products;
  const response = await env.ASSETS.fetch(new Request(new URL('/data/catalog.json', request.url)));
  if (!response.ok) fail('CATALOG_UNAVAILABLE', 503);
  const body = await response.json();
  if (!Array.isArray(body.products)) fail('CATALOG_UNAVAILABLE', 503);
  const products = new Map(body.products.filter(p => CATEGORIES.has(p.cat) && METALS.has(p.metal)).map(p => [p.id, p]));
  catalogCache = { products, until: Date.now() + 60000 };
  return products;
}
// VIP-клиенту доступны ещё и товары vip_only; для остальных их как будто нет (CART_INVALID)
async function catalogFor(request, env, user) {
  const products = await catalog(request, env);
  if (!user.vip_counterparty_id) return products;
  const vip = (await vipCatalog(env)).products.filter(p => CATEGORIES.has(p.cat) && METALS.has(p.metal));
  return vip.length ? new Map([...products, ...vip.map(p => [p.id, p])]) : products;
}
export function priceLines(lines, products) {
  if (!Array.isArray(lines) || !lines.length || lines.length > 50) fail('CART_INVALID');
  const quantities = new Map();
  return lines.map(line => {
    const p = products.get(line.id), qty = line.qty;
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 10 || !['stock', 'preorder'].includes(line.type)) fail('CART_INVALID');
    const size = line.size == null ? null : Number(line.size);
    const s = p.sizes?.find(s => Number(s.value) === size);
    const range = rangeSizes(p.sizeRange), inRange = size !== null && range.includes(size);
    const sized = !!p.sizes?.length || range.length > 0;
    // кольцо без размеров и без размерного ряда в 1С: размер уходит комментарием
    const sizeFromComment = !sized && p.cat === 'rings';
    if (sized && !s && !inRange || sizeFromComment && !(size >= 15 && size <= 22 && size * 2 % 1 === 0)) fail('SIZE_INVALID');
    if (!sized && !sizeFromComment && size !== null) fail('SIZE_INVALID');
    const v = (s?.variants || p.variants || []).find(v => Number(v.weight) === Number(line.weight));
    const key = [p.id, size, line.type, line.weight].join('|');
    const quantity = (quantities.get(key) || 0) + qty;
    quantities.set(key, quantity);
    if (line.type === 'stock' && (!v || !v.weight || quantity > v.stock)) fail('STOCK_CHANGED', 409);
    const price = Math.round(Number(line.type === 'stock' ? v.price : p.preorderPrice) * 100);
    if (!Number.isSafeInteger(price) || price <= 0) fail('PRICE_CHANGED', 409);
    return { id: p.id, name: `${p.name} ${p.article}`.trim(), article: p.article, image: p.image || 'assets/img/sofizar/monogram.webp',
      size, sizeId: s?.size_id || '', sizeNum: !s?.size_id && inRange ? size : null, sizeFromComment, type: line.type, weight: line.type === 'stock' ? v.weight : null, qty, price };
  });
}
export const publicOrder = row => ({ id: row.id, number: row.number, date: new Date(row.created_at * 1000).toISOString(),
  status: row.status, payUntil: row.status === 'pay' && row.pay_until ? new Date(row.pay_until * 1000).toISOString() : null, receive: row.receive, total: row.total / 100, deliveryFee: row.delivery_fee / 100,
  items: JSON.parse(row.items).map(i => ({ ...i, price: i.price / 100 })), comment: row.comment });
export async function placeOrder(request, env, user, body, now) {
  if (!user.first_name || !user.last_name) fail('PROFILE_REQUIRED', 422);
  // заказ принимается только после оплаты: пока онлайн-оплата не подключена, оформление закрыто
  if (!paymentsEnabled(env)) fail('PAYMENT_UNAVAILABLE', 503);
  const key = request.headers.get('idempotency-key');
  if (!/^[a-f0-9-]{36}$/.test(key || '')) fail('IDEMPOTENCY_REQUIRED');
  const digest = await hash(JSON.stringify(body));
  const existing = await env.DB.prepare('SELECT * FROM orders WHERE user_id=? AND request_key=?').bind(user.id, key).first();
  if (existing) { if (existing.request_hash !== digest) fail('IDEMPOTENCY_CONFLICT', 409); return { order: publicOrder(existing), duplicate: true }; }
  await rate(env.DB, 'orders:' + user.id, 10, 3600, now);
  if (!['pickup', 'courier'].includes(body.receive) || body.promo) fail('ORDER_INVALID');
  const address = textField(body.address, 400, 'ADDRESS_INVALID');
  if (body.receive === 'courier' && address.length < 8) fail('ADDRESS_REQUIRED', 422);
  const comment = textField(body.comment, 700, 'ORDER_INVALID');
  const location = deliveryPoint(body.location);
  const lines = priceLines(body.items, await catalogFor(request, env, user));
  // товар скрыт с сайта в админке — заказать его нельзя (как будто закончился)
  if ((await hiddenAmong(env, [...new Set(lines.map(l => String(l.id)))])).length) fail('STOCK_CHANGED', 409);
  const deliveryFee = 0; // доставка по Узбекистану бесплатная (самовывоз и курьер)
  const total = lines.reduce((n, l) => n + l.price * l.qty, deliveryFee);
  if (!Number.isSafeInteger(total) || !Number.isFinite(body.expectedTotal) || Math.abs(Math.round(body.expectedTotal * 100) - total) > 1) fail('PRICE_CHANGED', 409);
  const id = crypto.randomUUID(), number = orderNumber(id, now);
  const customer = { name: `${user.first_name} ${user.last_name}`, phone: user.phone, ...(user.email ? { email: user.email } : {}) };
  const statements = [env.DB.prepare(`INSERT INTO orders(id,number,user_id,request_key,request_hash,language,status,pay_until,receive,total,delivery_fee,customer,items,comment,created_at,updated_at)
    VALUES (?,?,?,?,?,?,'pay',?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,request_key) DO NOTHING`).bind(id, number, user.id, key, digest, user.language, now + PAY_WINDOW, body.receive, total, deliveryFee, JSON.stringify(customer), JSON.stringify(lines), comment, now, now)];
  for (const type of ['stock', 'preorder']) {
    const group = lines.filter(l => l.type === type);
    if (!group.length) continue;
    const partId = number + (type === 'stock' ? '-S' : '-P');
    const payload = { order_id: partId, order_type: type, currency: 'UZS', customer,
      // заказ VIP-клиента 1С: контрагент из GET /v2/vip-clients
      ...(user.vip_counterparty_id ? { vip_counterparty_id: user.vip_counterparty_id } : {}),
      // тестовый режим: заказ не уходит в учётную базу и не держит остаток
      ...(env.BILLING_TEST_ORDERS === '1' ? { is_test: true } : {}),
      // размер: size_id из /v2/stock, а размер из ряда, которого нет в /v2/stock, — числом size (только предзаказ)
      items: group.map(l => ({ item_id: l.id, ...(l.sizeNum != null ? { size: l.sizeNum } : { size_id: l.sizeId }), quantity: l.qty, price: l.price / 100, ...(type === 'stock' ? { weight: l.weight } : {}) })),
      total: group.reduce((n, l) => n + l.price * l.qty, 0) / 100,
      delivery: { method: body.receive, ...(body.receive === 'courier' ? { address, ...(location ? { location: { lat: location.lat, lon: location.lng }, comment: mapComment(location) } : {}) } : {}) },
      // в 1С заказ уходит только после подтверждения оплаты банком
      payment: { method: 'online', status: 'paid' },
      comment: [comment, ...group.filter(l => l.sizeFromComment).map(l => `${l.article}: размер ${l.size}`)].filter(Boolean).join('; ').slice(0, 1000) };
    statements.push(env.DB.prepare(`INSERT INTO order_parts(id,order_id,payload,updated_at)
      SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM orders WHERE id=?)`).bind(partId, id, JSON.stringify(payload), now, id));
  }
  statements.push(env.DB.prepare(`INSERT INTO order_history(id,order_id,kind,detail,created_at)
    SELECT ?,?,'created',?,? WHERE EXISTS(SELECT 1 FROM orders WHERE id=? AND request_hash=?)`).bind(id + ':h0', id, JSON.stringify({ status: 'pay', total }), now, id, digest));
  await env.DB.batch(statements);
  const saved = await env.DB.prepare('SELECT * FROM orders WHERE user_id=? AND request_key=?').bind(user.id, key).first();
  if (saved.request_hash !== digest) fail('IDEMPOTENCY_CONFLICT', 409);
  return { order: publicOrder(saved), duplicate: saved.id !== id };
}
// Банк подтвердил оплату: заказ принят — уходит в 1С (tick), менеджерам в Telegram и клиенту по SMS.
// Идемпотентно (повторный callback ничего не делает). Оплата после отмены по сроку — тревога менеджерам.
export async function markPaid(env, orderId, now, paymentRef) {
  if (typeof paymentRef !== 'string' || !paymentRef || paymentRef.length > 100) fail('PAYMENT_INVALID');
  const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first();
  if (!order) fail('ORDER_NOT_FOUND', 404);
  if (order.paid_at != null) return { ok: true, duplicate: true, late: false };
  if (order.status !== 'pay') {
    await env.DB.prepare(`INSERT OR IGNORE INTO notify_outbox(id,channel,text,created_at) VALUES (?,'alerts',?,?)`).bind(orderId + ':late-pay',
      `⚠️ Оплата пришла после отмены заказа ${order.number} (платёж ${paymentRef.slice(0, 60)}). Свяжитесь с клиентом: оформить заново или вернуть деньги.`, now).run();
    return { ok: false, late: true };
  }
  const next = order.status_version + 1, items = JSON.parse(order.items), guard = 'WHERE EXISTS(SELECT 1 FROM orders WHERE id=? AND status_version=? AND paid_at=?)';
  await env.DB.batch([
    env.DB.prepare("UPDATE orders SET status='new',status_version=?,paid_at=?,payment_ref=?,updated_at=? WHERE id=? AND status='pay' AND paid_at IS NULL AND status_version=?")
      .bind(next, now, paymentRef, now, orderId, order.status_version),
    env.DB.prepare(`INSERT OR IGNORE INTO order_history(id,order_id,kind,detail,created_at) SELECT ?,?,'status',?,? ${guard}`)
      .bind(orderId + ':paid', orderId, JSON.stringify({ from: 'pay', to: 'new', paymentRef }), now, orderId, next, now),
    env.DB.prepare(`INSERT OR IGNORE INTO notify_outbox(id,channel,text,created_at) SELECT ?,'orders',?,? ${guard}`)
      .bind(orderId + ':n', newOrderText(order.number, order.total / 100, order.receive, items.reduce((n, l) => n + l.qty, 0), items.some(l => l.type === 'preorder')), now, orderId, next, now),
    env.DB.prepare(`INSERT OR IGNORE INTO sms_outbox(id,order_id,phone,message,created_at) SELECT ?,?,?,?,? ${guard}`)
      .bind(orderId + ':0', orderId, JSON.parse(order.customer).phone, orderMessage(order.number, 'new', order.language), now, orderId, next, now),
  ]);
  const saved = await env.DB.prepare('SELECT paid_at FROM orders WHERE id=?').bind(orderId).first();
  return { ok: saved.paid_at != null, duplicate: saved.paid_at !== now, late: false };
}
// Срок оплаты вышел: заказ отменяется молча (клиенту ещё ничего не отправляли, в 1С он не уходил)
export async function expireUnpaid(env, now) {
  const due = "SELECT id FROM orders WHERE status='pay' AND paid_at IS NULL AND pay_until<?";
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO order_history(id,order_id,kind,detail,created_at)
      SELECT id||':expired',id,'cancelled','{"reason":"payment_timeout","from":"pay"}',? FROM orders WHERE status='pay' AND paid_at IS NULL AND pay_until<?`).bind(now, now),
    env.DB.prepare(`UPDATE order_parts SET status='cancelled',updated_at=? WHERE order_id IN (${due})`).bind(now, now),
    env.DB.prepare(`UPDATE orders SET status='cancelled',status_version=status_version+1,updated_at=? WHERE status='pay' AND paid_at IS NULL AND pay_until<?`).bind(now, now),
  ]);
}
export async function refreshOrderStatus(env, orderId, now) {
  const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first();
  // неоплаченный заказ живёт на сайте: его статус меняют только оплата и истечение срока
  if (!order || order.paid_at == null) return;
  const { results: parts } = await env.DB.prepare('SELECT status FROM order_parts WHERE order_id=?').bind(orderId).all();
  const values = parts.map(p => p.status);
  let status = values.every(s => s === 'cancelled') ? 'cancelled' : values.some(s => s === 'review' || s === 'cancelled') ? 'review' : values.reduce((a, b) => rank[a] < rank[b] ? a : b, 'done');
  if (!parts.length || status === order.status) return;
  // Compare-and-swap plus transactional outbox: one notification per committed transition.
  const next = order.status_version + 1;
  await env.DB.batch([
    env.DB.prepare('UPDATE orders SET status=?,status_version=?,updated_at=? WHERE id=? AND status_version=?').bind(status, next, now, orderId, order.status_version),
    env.DB.prepare(`INSERT OR IGNORE INTO sms_outbox(id,order_id,phone,message,sequence,created_at)
      SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM orders WHERE id=? AND status_version=? AND status=?)`).bind(orderId + ':' + next, orderId,
        JSON.parse(order.customer).phone, orderMessage(order.number, status, order.language), next, now, orderId, next, status),
    env.DB.prepare(`INSERT OR IGNORE INTO order_history(id,order_id,kind,detail,created_at)
      SELECT ?,?,'status',?,? WHERE EXISTS(SELECT 1 FROM orders WHERE id=? AND status_version=? AND status=?)`).bind(orderId + ':h' + next, orderId,
        JSON.stringify({ from: order.status, to: status }), now, orderId, next, status),
  ]);
}
export async function setPartStatus(env, part, status, version, now, pollWithoutVersion = false) {
  if (!STATUSES.includes(status) || !pollWithoutVersion && (!Number.isSafeInteger(version) || version <= 0)) fail('STATUS_INVALID');
  if (['done', 'cancelled'].includes(part.status) && status !== part.status || rank[status] != null && rank[part.status] != null && rank[status] < rank[part.status]) return false;
  const row = pollWithoutVersion
    ? await env.DB.prepare(`UPDATE order_parts SET status=?,updated_at=? WHERE id=? AND status=? AND source_version=? RETURNING order_id`).bind(status, now, part.id, part.status, part.source_version).first()
    : await env.DB.prepare(`UPDATE order_parts SET status=?,source_version=?,updated_at=? WHERE id=? AND source_version<? RETURNING order_id`).bind(status, version, now, part.id, version).first();
  if (row) await refreshOrderStatus(env, row.order_id, now);
  return !!row;
}

// Точка доставки с карты (курьер): необязательна, но если пришла — только реальные координаты.
// Курьеру уходит ссылкой на карту в delivery.comment заказа 1С.
export function deliveryPoint(value) {
  if (value == null) return null;
  const lat = Number(value?.lat), lng = Number(value?.lng);
  if (typeof value !== 'object' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) fail('LOCATION_INVALID');
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}
export const mapComment = ({ lat, lng }) => `Точка на карте: ${lat}, ${lng} https://yandex.uz/maps/?pt=${lng},${lat}&z=17&l=map`;
