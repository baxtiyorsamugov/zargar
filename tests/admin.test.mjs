import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness, cartBody } from './helpers/server.mjs';
import { hashPassword } from '../server/admin.mjs';

async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
async function addStaff(h, phone, role, password) {
  const id = randomUUID();
  await h.DB.prepare('INSERT INTO staff(id,phone,name,role,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
    .bind(id, phone, role + ' user', role, password ? await hashPassword(password) : null, h.now(), h.now()).run();
  return id;
}
// клиент админки: своя cookie и CSRF
function admin(h) {
  let cookie = '', csrf = '';
  return {
    get cookie() { return cookie; },
    async request(path, body, options = {}) {
      const method = options.method || (body === undefined ? 'GET' : 'POST'), tasks = [];
      const response = await h.handler(new Request('https://shop.test/api/admin' + path, { method, headers: { Origin: 'https://shop.test', 'X-SZ-Request': '1', 'CF-Connecting-IP': '192.0.2.9',
        ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...options.headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), h.env, { waitUntil: p => tasks.push(p) });
      await Promise.all(tasks);
      const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
      const data = await response.json(); if (data.csrf) csrf = data.csrf;
      return { status: response.status, headers: response.headers, data };
    },
    async login(phone, password, newPassword) {
      const r = await this.request('/login', { phone, password });
      if (r.status !== 200 || r.data.staff) return r; // пароль задан — вход сразу, без SMS
      h.advance(61);
      const code = h.messages.at(-1).message.match(/\b\d{6}\b/)[0];
      return this.request('/verify', { challengeId: r.data.challengeId, code, newPassword });
    },
  };
}
async function placeOrder(h) {
  const c = h.client(); await c.login('+998907777777');
  await c.request('/profile', { first: 'Aziza', last: 'Karimova', email: '', bday: '', lang: 'ru' }, { method: 'PUT' });
  const r = await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(r.status, 201); return r.data.order;
}

test('staff login: phone + password without SMS once the password is set; admin cookie is HttpOnly/Strict, wrong password is indistinguishable and locks after 5 tries', async t => {
  const h = await using(t); await addStaff(h, '+998901111111', 'admin', 'correct horse battery');
  const a = admin(h);
  assert.equal((await a.request('/me')).status, 401);
  assert.equal((await a.request('/login', { phone: '+998909999999', password: 'x'.repeat(12) })).data.error.code, 'LOGIN_INVALID');
  for (let i = 0; i < 5; i++) assert.equal((await a.request('/login', { phone: '+998901111111', password: 'wrong password!' })).data.error.code, 'LOGIN_INVALID');
  assert.equal((await a.request('/login', { phone: '+998901111111', password: 'correct horse battery' })).data.error.code, 'LOGIN_LOCKED');
  h.advance(901);
  const sent = h.messages.length;
  const ok = await a.login('+998901111111', 'correct horse battery');
  assert.equal(ok.status, 200); assert.equal(ok.data.staff.role, 'admin');
  assert.equal(h.messages.length, sent, 'no SMS for a password login');
  assert.match(ok.headers.get('set-cookie'), /__Host-sz-admin=.*HttpOnly; SameSite=Strict;.*Secure/);
  assert.equal((await a.request('/me')).data.staff.phone, '+998901111111');
  // клиентская сессия сайта не даёт доступа к админке
  const shopper = h.client(); await shopper.login('+998901111111');
  assert.equal((await h.handler(new Request('https://shop.test/api/admin/me', { headers: { Cookie: shopper.cookie } }), h.env, { waitUntil() {} })).status, 401);
});

test('first login sets the password through the SMS code; idle 30 minutes ends the session', async t => {
  const h = await using(t); await addStaff(h, '+998902222222', 'operator', null);
  const a = admin(h);
  const first = await a.request('/login', { phone: '+998902222222' });
  assert.equal(first.data.setPassword, true);
  const code = h.messages.at(-1).message.match(/\b\d{6}\b/)[0];
  assert.equal((await a.request('/verify', { challengeId: first.data.challengeId, code, newPassword: 'short' })).data.error.code, 'PASSWORD_WEAK');
  const ok = await a.request('/verify', { challengeId: first.data.challengeId, code, newPassword: 'operator password 1' });
  assert.equal(ok.status, 200); assert.equal(ok.data.staff.hasPassword, true);
  h.advance(31 * 60);
  assert.equal((await a.request('/me')).status, 401);
  const b = admin(h); h.advance(61);
  assert.equal((await b.login('+998902222222', 'operator password 1')).status, 200);
});

test('operator sees orders and prints, but cannot cancel, delete, see staff or the audit log (checked on the server)', async t => {
  const h = await using(t); await addStaff(h, '+998903333333', 'operator', 'operator password 1');
  const order = await placeOrder(h);
  const op = admin(h); await op.login('+998903333333', 'operator password 1');
  const list = await op.request('/orders');
  assert.equal(list.data.orders.length, 1); assert.equal(list.data.orders[0].number, order.number);
  assert.equal(list.data.orders[0].customer.phone, '+998907777777');
  const detail = await op.request('/orders/' + order.id);
  assert.equal(detail.data.order.items[0].article, 'R-100'); assert.equal(detail.data.history[0].kind, 'created');
  assert.equal(detail.data.parts[0].payment.status, 'paid'); // в 1С заказ уходит только оплаченным
  assert.equal((await op.request('/orders/' + order.id + '/action', { action: 'printed' })).status, 200);
  for (const action of ['cancel', 'delete', 'note', 'retry', 'resolve']) assert.equal((await op.request('/orders/' + order.id + '/action', { action, reason: 'x' })).status, 403);
  assert.equal((await op.request('/staff')).status, 403);
  assert.equal((await op.request('/audit')).status, 403);
  assert.equal((await h.DB.prepare('SELECT status FROM orders WHERE id=?').bind(order.id).first()).status, 'new');
});

test('admin delete is soft: hidden from lists, reason required, kept in history and audit, restorable', async t => {
  const h = await using(t); await addStaff(h, '+998904444444', 'admin', 'admin password 12');
  const order = await placeOrder(h);
  const a = admin(h); await a.login('+998904444444', 'admin password 12');
  assert.equal((await a.request('/orders/' + order.id + '/action', { action: 'delete' })).data.error.code, 'REASON_REQUIRED');
  assert.equal((await a.request('/orders/' + order.id + '/action', { action: 'delete', reason: 'Тестовый заказ' })).status, 200);
  assert.equal((await a.request('/orders')).data.orders.length, 0);
  const deleted = await a.request('/orders?deleted=1');
  assert.equal(deleted.data.orders[0].deleted, true);
  assert.ok(await h.DB.prepare('SELECT id FROM orders WHERE id=?').bind(order.id).first(), 'row stays in the database');
  const detail = await a.request('/orders/' + order.id);
  assert.equal(detail.data.order.deleteReason, 'Тестовый заказ');
  const kinds = detail.data.history.map(x => x.kind); assert.deepEqual(kinds, ['created', 'status', 'deleted']); // status — подтверждение оплаты
  assert.equal(detail.data.history[2].staff, 'admin user');
  assert.equal((await a.request('/orders/' + order.id + '/action', { action: 'restore', reason: 'Ошибка' })).status, 200);
  assert.equal((await a.request('/orders')).data.orders.length, 1);
  const log = await a.request('/audit');
  assert.deepEqual(log.data.entries.map(e => e.action).slice(0, 3), ['order_restored', 'order_deleted', 'login']);
});

test('admin cancel sets the order and its parts cancelled, queues the customer SMS, history keeps the reason', async t => {
  const h = await using(t); await addStaff(h, '+998905555555', 'admin', 'admin password 12');
  const order = await placeOrder(h);
  const a = admin(h); await a.login('+998905555555', 'admin password 12');
  assert.equal((await a.request('/orders/' + order.id + '/action', { action: 'cancel', reason: 'Клиент передумал' })).status, 200);
  assert.equal((await h.DB.prepare('SELECT status FROM orders WHERE id=?').bind(order.id).first()).status, 'cancelled');
  assert.equal((await h.DB.prepare("SELECT COUNT(*) n FROM order_parts WHERE order_id=? AND status<>'cancelled'").bind(order.id).first()).n, 0);
  assert.ok(await h.DB.prepare("SELECT id FROM sms_outbox WHERE order_id=? AND message LIKE '%отменён%'").bind(order.id).first());
  const detail = await a.request('/orders/' + order.id);
  assert.ok(detail.data.history.some(x => x.kind === 'cancelled' && x.detail.reason === 'Клиент передумал'));
});

test('problem orders: a 1C refusal shows the reason and the missing item; resolve hides it until a new error', async t => {
  const h = await using(t); await addStaff(h, '+998906666666', 'admin', 'admin password 12');
  const order = await placeOrder(h);
  await h.DB.prepare("UPDATE order_parts SET status='review',last_error='BILLING_409',error_detail=?,updated_at=? WHERE order_id=?")
    .bind(JSON.stringify({ error: 'not enough stock', items: [{ item_id: 'a1111111-1111-4111-8111-111111111111' }] }), h.now(), order.id).run();
  await h.DB.prepare("UPDATE orders SET status='review',updated_at=? WHERE id=?").bind(h.now(), order.id).run();
  const a = admin(h); await a.login('+998906666666', 'admin password 12');
  const problems = await a.request('/orders?problem=1');
  assert.equal(problems.data.orders.length, 1); assert.equal(problems.data.orders[0].problem, true);
  const detail = await a.request('/orders/' + order.id);
  assert.equal(detail.data.parts[0].error, 'BILLING_409'); assert.equal(detail.data.parts[0].missing[0].article, 'R-100');
  assert.equal((await a.request('/summary')).data.problems, 1);
  h.advance(5);
  assert.equal((await a.request('/orders/' + order.id + '/action', { action: 'resolve', reason: 'Предложили другой размер' })).status, 200);
  assert.equal((await a.request('/orders?problem=1')).data.orders.length, 0);
});

test('staff management: admin adds an operator, cannot lock themselves out; deactivation ends the sessions at once', async t => {
  const h = await using(t); const me = await addStaff(h, '+998901010101', 'admin', 'admin password 12');
  const a = admin(h); await a.login('+998901010101', 'admin password 12');
  const created = await a.request('/staff', { name: 'Dilnoza', phone: '90 202 02 02', role: 'operator' });
  assert.equal(created.status, 201); assert.equal(created.data.staff.hasPassword, false);
  assert.equal((await a.request('/staff', { name: 'Dup', phone: '+998902020202', role: 'operator' })).status, 409);
  assert.equal((await a.request('/staff/' + me, { name: 'Me', role: 'operator' }, { method: 'PUT' })).data.error.code, 'SELF_LOCKOUT');
  const op = admin(h); h.advance(61);
  const first = await op.request('/login', { phone: '+998902020202' });
  const code = h.messages.at(-1).message.match(/\b\d{6}\b/)[0];
  assert.equal((await op.request('/verify', { challengeId: first.data.challengeId, code, newPassword: 'operator password 2' })).status, 200);
  assert.equal((await op.request('/orders')).status, 200);
  await a.request('/staff/' + created.data.staff.id, { name: 'Dilnoza', role: 'operator', active: false }, { method: 'PUT' });
  assert.equal((await op.request('/orders')).status, 401);
  assert.ok((await a.request('/audit')).data.entries.some(e => e.action === 'staff_updated'));
});

test('admin API rejects cross-site requests and missing CSRF', async t => {
  const h = await using(t); await addStaff(h, '+998901212121', 'admin', 'admin password 12');
  const order = await placeOrder(h);
  const a = admin(h); await a.login('+998901212121', 'admin password 12');
  const evil = await h.handler(new Request('https://shop.test/api/admin/orders/' + order.id + '/action', { method: 'POST',
    headers: { Origin: 'https://evil.test', 'X-SZ-Request': '1', Cookie: a.cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', reason: 'x' }) }), h.env, { waitUntil() {} });
  assert.equal(evil.status, 403);
  const noCsrf = await h.handler(new Request('https://shop.test/api/admin/orders/' + order.id + '/action', { method: 'POST',
    headers: { Origin: 'https://shop.test', 'X-SZ-Request': '1', Cookie: a.cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', reason: 'x' }) }), h.env, { waitUntil() {} });
  assert.equal(noCsrf.status, 403);
});
