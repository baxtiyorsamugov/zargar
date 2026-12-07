import test from 'node:test';
import assert from 'node:assert/strict';
import { sendSms, otpMessage, orderMessage, rejectionReason, providerSmsId } from '../server/sms.mjs';
import { orderNumber } from '../server/orders.mjs';
import { desiredTemplates, templateSignature } from '../scripts/eskiz-templates.mjs';
import ordersApi from '../frontend/assets/js/orders.js';
const approved = () => Response.json({ result: [otpMessage('123456'), 'test', 'status'].map(original_text => ({ status: 'service', original_text })) });
test('Eskiz adapter authenticates on the server and sends normalized number, approved sender and stable message ID', async t => {
  const calls = [], env = { ESKIZ_EMAIL: 'adapter-test@example.invalid', ESKIZ_PASSWORD: 'test-password', ESKIZ_FROM: 'SOFIZAR' };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/user/templates')) return approved();
    return url.endsWith('/auth/login') ? Response.json({ data: { token: 'test-bearer' } }) : Response.json({ status: 'waiting', id: 'provider-123' });
  });
  const id = await sendSms(env, '+998901234567', otpMessage('123456'), 'challenge-test');
  assert.equal(id, 'provider-123'); assert.equal(calls.length, 3);
  assert.equal(calls[0].options.body.get('email'), env.ESKIZ_EMAIL); assert.equal(calls[0].options.body.get('password'), env.ESKIZ_PASSWORD);
  assert.equal(calls[2].options.headers.Authorization, 'Bearer test-bearer');
  assert.equal(calls[2].options.body.get('mobile_phone'), '998901234567'); assert.equal(calls[2].options.body.get('from'), 'SOFIZAR');
  assert.match(calls[2].options.body.get('user_sms_id'), /^\d{1,16}$/);
  await sendSms(env, '+998901234567', 'status', 'order:1'); assert.equal(calls.length, 4, 'valid token and template approval are reused');
});
test('Eskiz 401 renews credentials once; transport ambiguity is distinct from definite rejection', async t => {
  const env = { ESKIZ_EMAIL: 'renew-test@example.invalid', ESKIZ_PASSWORD: 'test-password' };
  let logins = 0, sends = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/user/templates')) return approved();
    if (url.endsWith('/auth/login')) return Response.json({ data: { token: 'token-' + ++logins } });
    return ++sends === 1 ? Response.json({}, { status: 401 }) : Response.json({ status: 'waiting', id: 'provider-2' });
  });
  assert.equal(await sendSms(env, '+998901234567', 'test', 'same-id'), 'provider-2'); assert.equal(logins, 2); assert.equal(sends, 2);
});
test('SMS send timeout and malformed success are held for reconciliation; login failure is safe to retry', async t => {
  const env = { ESKIZ_EMAIL: 'ambiguous-test@example.invalid', ESKIZ_PASSWORD: 'test-password' };
  let mode = 'timeout';
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/user/templates')) return approved();
    if (url.endsWith('/auth/login')) { if (mode === 'login-failure') throw new Error('offline'); return Response.json({ data: { token: 'token' } }); }
    if (mode === 'timeout') throw new Error('timeout');
    if (mode === 'bad-success') return new Response('invalid JSON');
    return Response.json({ message: 'template rejected' }, { status: 400 });
  });
  await assert.rejects(sendSms(env, '+998901234567', 'test', 'id'), e => e.code === 'SMS_UNCERTAIN');
  mode = 'bad-success'; await assert.rejects(sendSms(env, '+998901234567', 'test', 'id'), e => e.code === 'SMS_UNCERTAIN');
  mode = 'rejected'; await assert.rejects(sendSms(env, '+998901234567', 'test', 'id'), e => e.code === 'SMS_REJECTED');
  mode = 'login-failure'; await assert.rejects(sendSms({ ...env, ESKIZ_EMAIL: 'new@example.invalid' }, '+998901234567', 'test', 'id'), e => e.code === 'SMS_UNAVAILABLE');
});
test('pending templates cause no SMS send and become usable after approval refresh', async t => {
  const env = { ESKIZ_EMAIL: 'approval-test@example.invalid', ESKIZ_PASSWORD: 'test-password' };
  let now = 1800000000000, ready = false, sends = 0;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/auth/login')) return Response.json({ data: { token: 'test-token' } });
    if (url.endsWith('/user/templates')) return Response.json({ result: [{ original_text: 'test', status: ready ? 'service' : 'moderation' }] });
    sends++; return Response.json({ status: 'waiting', id: 'provider-approved' });
  });
  await assert.rejects(sendSms(env, '+998901234567', 'test', 'order:pending'), e => e.code === 'SMS_TEMPLATE_PENDING'); assert.equal(sends, 0);
  ready = true; now += 301000;
  assert.equal(await sendSms(env, '+998901234567', 'test', 'order:pending'), 'provider-approved'); assert.equal(sends, 1);
});
test('provider diagnostics contain only fixed stage, error code and HTTP status', async t => {
  const env = { ESKIZ_EMAIL: 'private@example.invalid', ESKIZ_PASSWORD: 'private-password' };
  const warnings = [], phone = '+998901234567', message = otpMessage('987654');
  t.mock.method(console, 'warn', (...args) => warnings.push(args));
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/auth/login')) return Response.json({ data: { token: 'private-bearer' } });
    if (url.endsWith('/user/templates')) return approved();
    return Response.json({ message: `${phone} ${message} private-password private-bearer` }, { status: 400 });
  });
  await assert.rejects(sendSms(env, phone, message, 'private-challenge'), e => e.code === 'SMS_REJECTED');
  assert.deepEqual(warnings, [['SOFIZAR_SMS_FAILURE', JSON.stringify({ stage: 'send_response', code: 'SMS_REJECTED', status: 400, reason: 'unclassified' })]]);
});
test('rejection classification returns fixed categories without returning provider details', () => {
  assert.equal(rejectionReason({message:'Phone number invalid'}),'recipient');
  assert.equal(rejectionReason({errors:{user_sms_id:['must be a valid value']}}),'tracking_id');
  assert.equal(rejectionReason({message:'Template not found'}),'template');
  assert.equal(rejectionReason({message:'Недостаточно средств на балансе'}),'balance');
  assert.equal(rejectionReason({message:'From invalid'}),'sender');
  assert.equal(rejectionReason({message:'private customer data'}),'unclassified');
});
test('long OTP and outbox IDs become stable bounded numeric Eskiz tracking IDs', async () => {
  const ids = ['80cd99dc-6fe1-43d0-8f29-d8b9ff95dbef', 'SZ-261207-123456789012345:ready:12'];
  const values = await Promise.all(ids.map(providerSmsId));
  for (let i = 0; i < ids.length; i++) {
    assert.match(values[i], /^\d{1,16}$/);
    assert.ok(Number.isSafeInteger(Number(values[i])));
    assert.equal(await providerSmsId(ids[i]), values[i], 'retries use the same tracking ID');
  }
  assert.notEqual(values[0], values[1]);
});
test('every supported status has a transactional message in all site languages', () => {
  for (const lang of ['uz', 'ru', 'en']) for (const status of ['new', 'prep', 'ready', 'way', 'done', 'cancelled', 'review']) {
    const text = orderMessage('SZ-123', status, lang); assert.match(text, /SOFIZAR/); assert.match(text, /SZ-123/); assert.ok(!text.includes('undefined'));
  }
});
test('new order references match Eskiz numeric template variables and the 1C order-ID contract', () => {
  const number = orderNumber('abcdefab-cdef-4fff-afff-ffffffffffff', 1800000000);
  assert.match(number, /^SZ-\d{6}-\d{15}$/);
  const sample = 'SZ-261204-123456789012345';
  for (const lang of ['uz', 'ru', 'en']) for (const status of ['new', 'prep', 'ready', 'way', 'done', 'cancelled', 'review']) {
    assert.equal(templateSignature(orderMessage(number, status, lang)), templateSignature(orderMessage(sample, status, lang)));
  }
  const payload = ordersApi.buildOrders([{ item_id: 'test-item', size_id: 'test-size', type: 'stock', weight: 2.5, quantity: 1, price: 1250000 }], {
    id: number, customer: { name: 'Test Customer', phone: '+998901234567' },
  })[0];
  assert.deepEqual(ordersApi.validateOrder(payload), []);
  const templates = desiredTemplates(); assert.equal(templates.length, 22); assert.equal(new Set(templates.map(item => templateSignature(item.text))).size, 22);
});
