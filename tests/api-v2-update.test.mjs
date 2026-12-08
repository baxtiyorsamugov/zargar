// API 1С v2, изменения 08.12.2026: размерный ряд, статусы и номер документа, точка доставки, тестовые заказы, VIP-клиенты.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness, product } from './helpers/server.mjs';
import { priceLines, rangeSizes } from '../server/orders.mjs';
import { tick } from '../server/jobs.mjs';

async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
const ranged = { ...product, id: 'c1111111-1111-4111-8111-111111111111', article: 'R-200', sizeRange: [16, 18] };
const VIP = { counterparty_id: '0f8fad5b-d9cb-469f-a165-70867728950e', login: 'client01', password: 's3cret', phone: '998901112233' };

test('size range: grid in 0.5 steps; preorder sends a size from the range as a number, sizes outside the range are refused', () => {
  assert.deepEqual(rangeSizes([16, 18]), [16, 16.5, 17, 17.5, 18]);
  assert.deepEqual(rangeSizes(null), []);
  const products = new Map([[ranged.id, ranged]]);
  const [pre] = priceLines([{ id: ranged.id, size: 16.5, type: 'preorder', qty: 1 }], products);
  assert.equal(pre.sizeNum, 16.5); assert.equal(pre.sizeId, '');
  const [stockSize] = priceLines([{ id: ranged.id, size: 17, type: 'preorder', qty: 1 }], products);
  assert.equal(stockSize.sizeId, 'size17', 'a size that exists in /v2/stock keeps its size_id'); assert.equal(stockSize.sizeNum, null);
  assert.throws(() => priceLines([{ id: ranged.id, size: 19, type: 'preorder', qty: 1 }], products), { code: 'SIZE_INVALID' });
  assert.throws(() => priceLines([{ id: ranged.id, size: null, type: 'preorder', qty: 1 }], products), { code: 'SIZE_INVALID' });
  assert.throws(() => priceLines([{ id: ranged.id, size: 16.5, type: 'stock', weight: 2.5, qty: 1 }], products), { code: 'STOCK_CHANGED' });
});

test('order payload: size from the range, map point as delivery.location, is_test in test mode', async t => {
  const h = await using(t);
  // кэш каталога общий на процесс: тот же набор товаров во всех тестах файла
  h.env.ASSETS = { fetch: async () => Response.json({ products: [product, ranged] }) };
  h.env.BILLING_TEST_ORDERS = '1';
  const c = h.client(); await c.login('+998901230001');
  await c.request('/profile', { first: 'A', last: 'B', email: '', bday: '', lang: 'ru' }, { method: 'PUT' });
  const res = await c.request('/orders', { items: [{ id: ranged.id, size: 17.5, type: 'preorder', qty: 1 }], receive: 'courier', address: 'Ташкент, ул. Навои, 10',
    location: { lat: 41.3, lng: 69.25 }, comment: '', expectedTotal: 1100000 }, { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  const payload = JSON.parse((await h.DB.prepare('SELECT payload FROM order_parts').first()).payload);
  assert.deepEqual(payload.items[0], { item_id: ranged.id, size: 17.5, quantity: 1, price: 1100000 });
  assert.deepEqual(payload.delivery.location, { lat: 41.3, lon: 69.25 });
  assert.equal(payload.is_test, true);
  assert.equal(payload.vip_counterparty_id, undefined);
});

test('statuses: document_number is kept, v2 statuses map to site statuses, rejected goes to problem orders with the reason', async t => {
  const h = await using(t);
  h.env.ORDER_API_URL = 'https://billing.test/v2';
  const c = h.client(); await c.login('+998901230002');
  await c.request('/profile', { first: 'A', last: 'B', email: '', bday: '', lang: 'ru' }, { method: 'PUT' });
  await c.request('/orders', { items: [{ id: product.id, size: 17, weight: 2.5, type: 'stock', qty: 1 }], receive: 'pickup', address: '', comment: '', expectedTotal: 1250000 }, { headers: { 'Idempotency-Key': randomUUID() } });
  let reply = { status: 'accepted', version: 1, document_number: null };
  h.setBilling(async (path, body) => ({ status: body ? 201 : 200, body: { ...reply } }));
  const part = () => h.DB.prepare('SELECT * FROM order_parts').first();
  const order = () => h.DB.prepare('SELECT * FROM orders').first();
  const call = async (env, path, body) => { h.billingCalls.push({ path, body }); return { status: body ? 201 : 200, body: { ...reply } }; };
  h.advance(200); await tick(h.env, h.now(), h.send, call);
  assert.equal((await part()).billing_status, 'accepted'); assert.equal((await order()).status, 'new');
  reply = { status: 'created', version: 1, document_number: 'ЗК-000123' };
  h.advance(200); await tick(h.env, h.now(), h.send, call);
  assert.equal((await part()).document_number, 'ЗК-000123'); assert.equal((await order()).status, 'prep', 'same version, new status — still applied');
  reply = { status: 'ready_for_pickup', version: 1, document_number: null };
  h.advance(200); await tick(h.env, h.now(), h.send, call);
  assert.equal((await part()).document_number, 'ЗК-000123', 'number survives when Billing stops repeating it');
  assert.equal((await order()).status, 'ready');
  reply = { status: 'rejected', version: 1, message: 'Нет на складе' };
  h.advance(200); await tick(h.env, h.now(), h.send, call);
  const p = await part();
  assert.equal(p.status, 'review'); assert.equal(p.last_error, 'BILLING_REJECTED'); assert.match(p.error_detail, /Нет на складе/);
  assert.ok(await h.DB.prepare("SELECT 1 FROM notify_outbox WHERE channel='alerts'").first());
});

test('VIP clients: login with 1C credentials, orders carry vip_counterparty_id, removed clients lose VIP and their sessions', async t => {
  const h = await using(t);
  h.env.ORDER_API_URL = 'https://billing.test/v2';
  let list = [VIP];
  h.setBilling(async (path, body) => {
    if (path.startsWith('/vip-clients')) {
      const login = new URLSearchParams(path.split('?')[1] || '').get('login');
      return { status: 200, body: { total: 0, items: list.filter(c => !login || c.login.toLowerCase() === login.toLowerCase()) } };
    }
    return { status: body ? 201 : 200, body: { status: 'accepted', version: 1 } };
  });
  const c = h.client();
  assert.equal((await c.request('/config')).data.vipEnabled, true);
  const bad = await c.request('/auth/vip', { login: 'client01', password: 'wrong', lang: 'ru' });
  assert.equal(bad.status, 401); assert.equal(bad.data.error.code, 'VIP_INVALID');
  assert.equal((await c.request('/auth/vip', { login: 'nobody', password: 's3cret' })).data.error.code, 'VIP_INVALID');
  const ok = await c.request('/auth/vip', { login: 'CLIENT01', password: 's3cret', lang: 'ru' });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal(ok.data.user.vip, true); assert.equal(ok.data.user.phone, '+998901112233');
  await c.request('/profile', { first: 'A', last: 'B', email: '', bday: '', lang: 'ru' }, { method: 'PUT' });
  const placed = await c.request('/orders', { items: [{ id: product.id, size: 17, weight: 2.5, type: 'stock', qty: 1 }], receive: 'pickup', address: '', comment: '', expectedTotal: 1250000 }, { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(placed.status, 201, JSON.stringify(placed.data));
  assert.equal(JSON.parse((await h.DB.prepare('SELECT payload FROM order_parts').first()).payload).vip_counterparty_id, VIP.counterparty_id);
  const noPhone = { ...VIP, login: 'client02', phone: null, counterparty_id: '1f8fad5b-d9cb-469f-a165-70867728950e' };
  list = [VIP, noPhone];
  assert.equal((await h.client().request('/auth/vip', { login: 'client02', password: 's3cret' })).data.error.code, 'VIP_NO_PHONE');
  // клиента убрали из VIP в 1С: через час фоновая задача снимает отметку и закрывает вход
  list = [];
  const call = async (env, path, body) => path.startsWith('/vip-clients') ? { status: 200, body: { total: 0, items: [] } } : { status: body ? 201 : 200, body: { status: 'accepted', version: 1 } };
  await tick(h.env, h.now(), h.send, call);
  assert.equal((await h.DB.prepare("SELECT vip_counterparty_id v FROM users WHERE phone='+998901112233'").first()).v, null);
  assert.equal((await c.request('/session')).data.user, null);
});
