import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness, cartBody, pendant } from './helpers/server.mjs';
import { ApiError, normalizePhone } from '../server/security.mjs';
import { tick, drainSms } from '../server/jobs.mjs';
import { setPartStatus, markPaid } from '../server/orders.mjs';
async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
async function profiled(h, phone) { const c = h.client(); await c.login(phone); await c.request('/profile', { first: 'Aziza', last: 'Karimova', email: '', bday: '', lang: 'ru' }, { method: 'PUT' }); return c; }
test('phone validation accepts Uzbekistan formatting and rejects arbitrary destinations', () => {
  assert.equal(normalizePhone('(90) 123-45-67'), '+998901234567');
  for (const value of ['+79991234567', '9989012345670', '99890abc4567', '']) assert.throws(() => normalizePhone(value));
});
test('first login creates a persistent user; logout revokes the session; a fresh browser restores the same profile', async t => {
  const h = await using(t), a = h.client();
  const first = await a.login(); assert.equal(first.data.isNew, true); assert.equal(first.data.user.onboardingCompleted, false);
  assert.match(first.headers.get('set-cookie'), /__Host-sz-session=.*HttpOnly; SameSite=Lax;.*Secure/);
  assert.match(first.headers.get('cache-control'), /no-store/);
  const profile = { first: 'Aziza', last: 'Karimova', email: 'aziza@example.com', bday: '1995-05-14', lang: 'ru', addresses: [{ title: 'Home', text: 'Tashkent, Example street 10' }] };
  const saved = await a.request('/profile', profile, { method: 'PUT' }); assert.equal(saved.status, 200);
  assert.equal((await a.request('/auth/logout', {})).status, 200);
  assert.equal((await a.request('/orders')).status, 401);
  h.advance(61); const b = h.client(), second = await b.login();
  assert.equal(second.data.isNew, false); assert.equal(second.data.user.id, first.data.user.id);
  assert.equal(second.data.user.first, 'Aziza'); assert.equal(second.data.user.addresses[0].text, profile.addresses[0].text);
  assert.equal(second.data.user.onboardingCompleted, true);
});
test('skipping optional onboarding is saved; verified phone cannot be replaced through profile input', async t => {
  const h = await using(t), c = h.client(); await c.login();
  const saved = await c.request('/profile', { phone: '+998991111111' }, { method: 'PUT' });
  assert.equal(saved.data.user.phone, '+998901234567'); assert.equal(saved.data.user.first, ''); assert.equal(saved.data.user.onboardingCompleted, true);
  assert.equal((await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } })).data.error.code, 'PROFILE_REQUIRED');
});
test('OTP is not returned or stored in plain text; cooldown, expiry, attempt limit and one-time use are enforced', async t => {
  const h = await using(t), c = h.client();
  const r = await c.request('/auth/request', { phone: '+998901234567' }), code = h.messages.at(-1).message.match(/\b\d{6}\b/)[0];
  assert.ok(!JSON.stringify(r.data).includes(code));
  const row = await h.DB.prepare('SELECT * FROM otp_challenges WHERE id=?').bind(r.data.challengeId).first(); assert.notEqual(row.code_hash, code); assert.equal(row.code_hash.length, 64);
  assert.equal((await c.request('/auth/request', { phone: '+998901234567' })).status, 429);
  for (let i = 0; i < 5; i++) assert.equal((await c.request('/auth/verify', { challengeId: r.data.challengeId, code: code === '000000' ? '111111' : '000000' })).status, 400);
  assert.equal((await c.request('/auth/verify', { challengeId: r.data.challengeId, code })).data.error.code, 'CODE_EXPIRED');
  h.advance(61); const r2 = await c.request('/auth/request', { phone: '+998901234567' }); h.advance(301);
  assert.equal((await c.request('/auth/verify', { challengeId: r2.data.challengeId, code: h.messages.at(-1).message.match(/\b\d{6}\b/)[0] })).data.error.code, 'CODE_EXPIRED');
});
test('concurrent correct OTP submissions create only one session; replay is rejected', async t => {
  const h = await using(t), c = h.client(), r = await c.request('/auth/request', { phone: '+998901234567' });
  const body = { challengeId: r.data.challengeId, code: h.messages.at(-1).message.match(/\b\d{6}\b/)[0] };
  const responses = await Promise.all([c.request('/auth/verify', body), c.request('/auth/verify', body)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 400]);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM sessions').first()).n, 1);
  assert.equal((await c.request('/auth/verify', body)).status, 400);
});
test('resending invalidates the older challenge, and gateway failure never enables a login', async t => {
  const h = await using(t), c = h.client(); const first = await c.request('/auth/request', { phone: '+998901234567' });
  const code = h.messages.at(-1).message.match(/\b\d{6}\b/)[0]; h.advance(61);
  await c.request('/auth/request', { phone: '+998901234567' });
  assert.equal((await c.request('/auth/verify', { challengeId: first.data.challengeId, code })).status, 400);
  h.advance(61); h.smsFailure(new ApiError('SMS_UNAVAILABLE', 503));
  assert.equal((await c.request('/auth/request', { phone: '+998901234567' })).status, 503);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM users').first()).n, 0);
});
test('cross-origin, missing CSRF, oversized input and expired sessions are rejected', async t => {
  const h = await using(t), c = await profiled(h);
  assert.equal((await c.request('/profile', {}, { method: 'PUT', headers: { Origin: 'https://evil.test' } })).status, 403);
  assert.equal((await c.request('/profile', {}, { method: 'PUT', headers: { 'X-CSRF-Token': '' } })).status, 403);
  assert.equal((await c.request('/profile', { first: 'x'.repeat(30000) }, { method: 'PUT' })).status, 413);
  h.advance(2592001); assert.equal((await c.request('/orders')).status, 401);
});
test('checkout derives prices and identity on the server, and requires complete delivery data', async t => {
  const h = await using(t), c = await profiled(h), options = { headers: { 'Idempotency-Key': randomUUID() } };
  assert.equal((await c.request('/orders', { ...cartBody(), expectedTotal: 1 }, options)).data.error.code, 'PRICE_CHANGED');
  assert.equal((await c.request('/orders', { ...cartBody(), receive: 'courier' }, options)).data.error.code, 'ADDRESS_REQUIRED');
  const body = cartBody(); body.items[0].qty = 4; body.expectedTotal *= 4;
  assert.equal((await c.request('/orders', body, options)).data.error.code, 'STOCK_CHANGED');
  const result = await c.request('/orders', { ...cartBody(), customer: { phone: '+998991111111' } }, options); assert.equal(result.status, 201);
  const stored = await h.DB.prepare('SELECT customer FROM orders').first(); assert.equal(JSON.parse(stored.customer).phone, '+998901234567');
});
test('courier delivery point from the map reaches 1C as a map link; bad coordinates are rejected', async t => {
  const h = await using(t), c = await profiled(h);
  const fee = 0; // доставка по Узбекистану бесплатная
  const base = { ...cartBody(), receive: 'courier', address: 'Ташкент, Юнусабадский район, улица Амира Темура, 108, кв. 18' };
  base.expectedTotal += fee;
  const bad = await c.request('/orders', { ...base, location: { lat: 'x', lng: 69.28 } }, { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(bad.data.error.code, 'LOCATION_INVALID');
  const ok = await c.request('/orders', { ...base, location: { lat: 41.3378125, lng: 69.2849987 } }, { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(ok.status, 201);
  const part = JSON.parse((await h.DB.prepare('SELECT payload FROM order_parts').first()).payload);
  assert.equal(part.delivery.method, 'courier');
  assert.equal(part.delivery.address, base.address);
  assert.equal(part.delivery.comment, 'Точка на карте: 41.337813, 69.284999 https://yandex.uz/maps/?pt=69.284999,41.337813&z=17&l=map');
});
test('checkout accepts the separate pendant category without requiring a ring size', async t => {
  const h = await using(t), c = await profiled(h);
  const body = { ...cartBody(), items: [{ id: pendant.id, size: null, weight: 1.4, type: 'stock', qty: 1 }], expectedTotal: 1400000 };
  const result = await c.request('/orders', body, { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(result.status, 201);
  assert.equal(result.data.order.items[0].article, 'P-100');
  assert.equal(result.data.order.items[0].size, null);
  assert.equal(result.data.order.total, 1400000);
});
test('concurrent checkout retries create one order and one SMS; changed payload cannot reuse the key', async t => {
  const h = await using(t), c = await profiled(h), key = randomUUID(), options = { headers: { 'Idempotency-Key': key } }, body = cartBody();
  const results = await Promise.all([c.request('/orders', body, options), c.request('/orders', body, options)]);
  assert.ok(results.every(r => [200, 201].includes(r.status))); assert.equal(results[0].data.order.id, results[1].data.order.id);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM orders').first()).n, 1);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM order_parts').first()).n, 1);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM sms_outbox').first()).n, 1);
  assert.equal((await c.request('/orders', { ...body, comment: 'Changed' }, options)).status, 409);
  const other = await profiled(h, '+998901234568'); assert.equal((await other.request('/orders')).data.orders.length, 0);
});
test('status webhook is authenticated, deduplicated, monotonic and sends a single status SMS', async t => {
  const h = await using(t), c = await profiled(h); await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  const part = await h.DB.prepare('SELECT * FROM order_parts').first(), event = { eventId: 'event-1', orderId: part.id, status: 'ready', version: 1 };
  assert.equal((await c.request('/integrations/order-status', event)).status, 403);
  const options = { headers: { Authorization: 'Bearer ' + h.env.INTEGRATION_SECRET } };
  assert.equal((await c.request('/integrations/order-status', event, options)).data.changed, true);
  assert.equal((await c.request('/integrations/order-status', event, options)).data.duplicate, true);
  assert.equal((await c.request('/integrations/order-status', { ...event, eventId: 'stale', status: 'prep', version: 2 }, options)).data.changed, false);
  assert.equal((await c.request('/orders')).data.orders[0].status, 'ready');
  assert.equal(h.messages.filter(m => m.id.includes(':')).length, 2);
});
test('SMS queue retries definite failures, holds ambiguous sends and never sends them twice', async t => {
  const h = await using(t), c = await profiled(h); h.smsFailure(new ApiError('SMS_REJECTED', 503));
  await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal((await h.DB.prepare('SELECT state FROM sms_outbox').first()).state, 'pending');
  h.advance(61); h.smsFailure(new ApiError('SMS_UNCERTAIN', 503)); await drainSms(h.env, h.now(), h.send);
  assert.equal((await h.DB.prepare('SELECT state FROM sms_outbox').first()).state, 'uncertain');
  const count = h.messages.length; h.advance(5000); h.smsFailure(null); await drainSms(h.env, h.now(), h.send); assert.equal(h.messages.length, count);
});
test('1C submission runs server-side with stable IDs and status polling updates the account', async t => {
  const h = await using(t), c = await profiled(h); await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  h.env.ORDER_API_URL = 'https://billing.test/v2';
  let attempts = 0, id;
  const call = async (_env, path, payload) => { attempts++; if (payload) { if (id) assert.equal(payload.order_id, id); id = payload.order_id; } return attempts === 1 ? { status: 503 } : { status: 201, body: { status: 'prep', version: h.now() } }; };
  await tick(h.env, h.now(), h.send, call); h.advance(61); await tick(h.env, h.now(), h.send, call);
  assert.equal(attempts, 2); assert.equal((await c.request('/orders')).data.orders[0].status, 'prep');
});
test('polling without a version does not overwrite webhook versions; later webhook stages still work', async t => {
  const h = await using(t), c = await profiled(h); await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  const part = await h.DB.prepare('SELECT * FROM order_parts').first();
  await setPartStatus(h.env, part, 'prep', NaN, h.now(), true);
  const updated = await h.DB.prepare('SELECT * FROM order_parts').first(); assert.equal(updated.source_version, 0);
  assert.equal(await setPartStatus(h.env, updated, 'ready', 1, h.now()), true);
  assert.equal((await c.request('/orders')).data.orders[0].status, 'ready');
});
test('notifications preserve per-order sequence even when two transitions share the same second', async t => {
  const h = await using(t), c = await profiled(h); h.smsFailure(new ApiError('SMS_REJECTED', 503));
  await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  await drainSms(h.env, h.now(), h.send); // первое SMS «принят» (после оплаты) не ушло — ждёт повтора
  const part = await h.DB.prepare('SELECT * FROM order_parts').first(); await setPartStatus(h.env, part, 'ready', 1, h.now());
  h.smsFailure(null); const count = h.messages.length; await drainSms(h.env, h.now(), h.send);
  assert.equal(h.messages.length, count, 'ready notification waits for the pending initial notification');
  h.advance(61); await drainSms(h.env, h.now(), h.send); await drainSms(h.env, h.now(), h.send);
  assert.match(h.messages.at(-2).message, /принят/); assert.match(h.messages.at(-1).message, /готов к выдаче/);
});
test('waiting for a moderated template preserves the notification without consuming send attempts', async t => {
  const h = await using(t), c = await profiled(h); h.smsFailure(new ApiError('SMS_TEMPLATE_PENDING', 503));
  await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  for (let i=0;i<6;i++) { h.advance(301); await drainSms(h.env,h.now(),h.send); }
  const waiting = await h.DB.prepare('SELECT * FROM sms_outbox').first(); assert.equal(waiting.state,'pending'); assert.equal(waiting.attempts,0);
  h.advance(301); h.smsFailure(null); await drainSms(h.env,h.now(),h.send);
  const sent = await h.DB.prepare('SELECT * FROM sms_outbox').first(); assert.equal(sent.state,'sent'); assert.equal(sent.attempts,1);
});
test('daily SMS budget is shared across numbers and an unconfigured backend fails closed', async t => {
  const h = await using(t), c = h.client(); h.env.SMS_DAILY_LIMIT = '1';
  assert.equal((await c.request('/auth/request', { phone: '+998901234567' })).status, 200);
  assert.equal((await c.request('/auth/request', { phone: '+998901234568' })).status, 429); assert.equal(h.messages.length, 1);
  delete h.env.AUTH_SECRET;
  assert.equal((await c.request('/config')).data.smsEnabled, false); assert.equal((await c.request('/auth/request', { phone: '+998901234569' })).status, 503);
});
test('an OTP with an ambiguous gateway response remains usable if the SMS actually arrived', async t => {
  const h = await using(t), c = h.client(); h.smsFailure(new ApiError('SMS_UNCERTAIN', 503));
  const result = await c.request('/auth/request', { phone: '+998901234567' });
  assert.equal(result.status, 200); assert.equal(result.data.smsPending, true);
  const code = h.messages.at(-1).message.match(/\b\d{6}\b/)[0];
  assert.equal((await c.request('/auth/verify', { challengeId: result.data.challengeId, code })).status, 200);
});

test('order waits for payment: nothing reaches 1C, Telegram or SMS until the bank confirms it', async t => {
  const h = await using(t), c = await profiled(h); h.autoPay(false); h.env.ORDER_API_URL = 'https://billing.test/v2';
  const sent = h.messages.length, calls = [], call = async (_env, path, body) => { calls.push({ path, body }); return { status: 201, body: { status: 'accepted' } }; };
  const placed = await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(placed.status, 201); assert.equal(placed.data.order.status, 'pay'); assert.ok(placed.data.order.payUntil);
  await tick(h.env, h.now(), h.send, call);
  assert.equal(calls.length, 0); assert.equal(h.messages.length, sent);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM notify_outbox').first()).n, 0);
  assert.equal((await markPaid(h.env, placed.data.order.id, h.now(), 'nbu-1')).ok, true);
  assert.equal((await markPaid(h.env, placed.data.order.id, h.now(), 'nbu-1')).duplicate, true);
  h.advance(1); await tick(h.env, h.now(), h.send, call);
  assert.equal(calls.filter(x => x.body).length, 1); assert.equal(calls[0].body.payment.status, 'paid');
  assert.match(h.messages.at(-1).message, /принят/);
  assert.equal((await h.DB.prepare("SELECT COUNT(*) n FROM notify_outbox WHERE channel='orders'").first()).n, 1);
});
test('unpaid order is cancelled after 30 minutes; a late payment alerts managers instead of reviving it', async t => {
  const h = await using(t), c = await profiled(h); h.autoPay(false);
  const placed = await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  h.advance(1799); await tick(h.env, h.now(), h.send);
  assert.equal((await c.request('/orders')).data.orders[0].status, 'pay');
  h.advance(2); await tick(h.env, h.now(), h.send);
  assert.equal((await c.request('/orders')).data.orders[0].status, 'cancelled');
  assert.equal((await h.DB.prepare('SELECT status FROM order_parts').first()).status, 'cancelled');
  const late = await markPaid(h.env, placed.data.order.id, h.now(), 'nbu-late');
  assert.equal(late.late, true);
  assert.equal((await h.DB.prepare("SELECT COUNT(*) n FROM notify_outbox WHERE channel='alerts'").first()).n, 1);
  assert.equal((await c.request('/orders')).data.orders[0].status, 'cancelled');
});
test('checkout is closed while online payment is not connected', async t => {
  const h = await using(t), c = await profiled(h); delete h.env.PAYMENTS_ENABLED;
  assert.equal((await c.request('/config')).data.paymentsEnabled, false);
  const r = await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } });
  assert.equal(r.status, 503); assert.equal(r.data.error.code, 'PAYMENT_UNAVAILABLE');
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM orders').first()).n, 0);
});
