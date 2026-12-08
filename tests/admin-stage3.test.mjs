import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness, cartBody, product } from './helpers/server.mjs';
import { hashPassword } from '../server/admin.mjs';
import { tick } from '../server/jobs.mjs';

async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
async function staff(h, role) {
  const phone = '+99890' + String(Math.floor(1000000 + Math.random() * 8999999));
  await h.DB.prepare('INSERT INTO staff(id,phone,name,role,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
    .bind(randomUUID(), phone, role, role, await hashPassword('password ' + role + ' 1'), h.now(), h.now()).run();
  let cookie = '', csrf = '';
  const c = { async request(path, body, options = {}) {
    const method = options.method || (body === undefined ? 'GET' : 'POST');
    const res = await h.handler(new Request('https://shop.test/api' + path, { method, headers: { Origin: 'https://shop.test', 'X-SZ-Request': '1', ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), h.env, { waitUntil() {} });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; } if (data?.csrf) csrf = data.csrf;
    return { status: res.status, headers: res.headers, data };
  } };
  assert.equal((await c.request('/admin/login', { phone, password: 'password ' + role + ' 1' })).status, 200);
  return c;
}
async function customer(h, phone = '+998901230000') {
  const c = h.client(); await c.login(phone);
  await c.request('/profile', { first: 'A', last: 'B', email: '', bday: '', lang: 'ru' }, { method: 'PUT' }); return c;
}

test('product visibility: hidden products disappear from the site script and cannot be ordered; operators cannot change it', async t => {
  const h = await using(t), cm = await staff(h, 'content');
  const list = await cm.request('/admin/products?q=R-100');
  assert.equal(list.data.products[0].article, 'R-100');
  assert.equal((await cm.request('/admin/products/' + product.id, { hidden: true, pinned: false, badge: 'popular' }, { method: 'PUT' })).status, 200);
  const script = await (await h.handler(new Request('https://shop.test/api/catalog/overrides.js'), h.env, { waitUntil() {} })).text();
  assert.match(script, /^window\.SZ_OVERRIDES=/); assert.ok(script.includes(product.id));
  const c = await customer(h);
  assert.equal((await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } })).data.error.code, 'STOCK_CHANGED');
  await cm.request('/admin/products/' + product.id, { hidden: false, pinned: false, badge: '' }, { method: 'PUT' });
  assert.equal((await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } })).status, 201);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) n FROM product_flags').first()).n, 0, 'cleared flags remove the row');
  const op = await staff(h, 'operator');
  assert.equal((await op.request('/admin/products/' + product.id, { hidden: true }, { method: 'PUT' })).status, 403);
});

test('telegram: a new order is queued without the customer phone and sent by the background job; system status reflects it', async t => {
  const h = await using(t);
  const c = await customer(h, '+998905556677');
  const order = (await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } })).data.order;
  const queued = await h.DB.prepare("SELECT * FROM notify_outbox WHERE channel='orders'").first();
  assert.ok(queued.text.includes(order.number)); assert.ok(!queued.text.includes('905556677'));
  const sent = [], realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { if (String(url).startsWith('https://api.telegram.org/')) { sent.push(JSON.parse(init.body)); return new Response('{"ok":true}'); } return realFetch(url, init); };
  t.after(() => { globalThis.fetch = realFetch; });
  Object.assign(h.env, { TELEGRAM_BOT_TOKEN: 'test-only-token', TELEGRAM_ORDERS_CHAT: '-100123' });
  await tick(h.env, h.now(), h.send);
  assert.equal(sent.length, 1); assert.equal(sent[0].chat_id, '-100123');
  assert.equal((await h.DB.prepare("SELECT state FROM notify_outbox WHERE id=?").bind(queued.id).first()).state, 'sent');
  const a = await staff(h, 'admin');
  const sys = await a.request('/admin/system');
  assert.equal(sys.data.telegram.configured, true); assert.equal(sys.data.jobs.lastRun, h.now()); assert.equal(sys.data.sms.configured, true);
  assert.equal((await (await staff(h, 'operator')).request('/admin/system')).status, 403);
});

test('banners: popup and between-cards slots are accepted', async t => {
  const h = await using(t), cm = await staff(h, 'content');
  for (const slot of ['popup', 'listing']) {
    const r = await cm.request('/admin/banners', { slot, category: slot === 'listing' ? 'rings' : '', content: { ru: { title: 'x', text: '', button: '' } }, langs: ['ru'], imageDesktop: 'uploads/banners/2026-12/a.webp' });
    assert.equal(r.status, 201, JSON.stringify(r.data));
  }
});
