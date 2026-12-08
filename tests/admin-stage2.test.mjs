import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness, cartBody } from './helpers/server.mjs';
import { hashPassword } from '../server/admin.mjs';
import { dayOf } from '../server/stats.mjs';

async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
async function staffClient(h, role) {
  const phone = '+99890' + String(Math.floor(1000000 + Math.random() * 8999999));
  await h.DB.prepare('INSERT INTO staff(id,phone,name,role,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
    .bind(randomUUID(), phone, role, role, await hashPassword('password ' + role + ' 1'), h.now(), h.now()).run();
  let cookie = '', csrf = '';
  const c = {
    async request(path, body, options = {}) {
      const method = options.method || (body === undefined ? 'GET' : 'POST');
      const isRaw = body instanceof Uint8Array;
      const res = await h.handler(new Request('https://shop.test/api' + path, { method, headers: { Origin: 'https://shop.test', 'X-SZ-Request': '1',
        ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(body === undefined ? {} : { 'Content-Type': isRaw ? 'image/webp' : 'application/json' }), ...options.headers },
        ...(body === undefined ? {} : { body: isRaw ? body : JSON.stringify(body) }) }), h.env, { waitUntil() {} });
      const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
      const data = await res.json(); if (data.csrf) csrf = data.csrf;
      return { status: res.status, headers: res.headers, data };
    },
  };
  assert.equal((await c.request('/admin/login', { phone, password: 'password ' + role + ' 1' })).status, 200);
  return c;
}
async function order(h, phone) {
  const c = h.client(); await c.login(phone);
  await c.request('/profile', { first: 'A', last: 'B', email: '', bday: '', lang: 'ru' }, { method: 'PUT' });
  const r = await c.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } }); assert.equal(r.status, 201); return r.data.order;
}
const hit = (h, vid, extra = {}) => h.handler(new Request('https://shop.test/api/stats/hit', { method: 'POST', headers: { Origin: 'https://shop.test', 'X-SZ-Request': '1', 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', ...extra.headers },
  body: JSON.stringify({ vid, source: 'instagram', device: 'mobile', region: 'TK', ...extra.body }) }), h.env, { waitUntil() {} });

test('visit counter: unique visitors per day without storing the browser id; bots and other sites are ignored', async t => {
  const h = await using(t), vid = randomUUID();
  for (let i = 0; i < 3; i++) assert.equal((await hit(h, vid)).status, 200);
  assert.equal((await hit(h, randomUUID(), { headers: { 'User-Agent': 'Googlebot/2.1' } })).status, 200);
  assert.equal((await hit(h, randomUUID(), { headers: { Origin: 'https://evil.test' } })).status, 403);
  const rows = (await h.DB.prepare('SELECT * FROM visits').all()).results;
  assert.equal(rows.length, 1); assert.equal(rows[0].views, 3); assert.notEqual(rows[0].vid, vid); assert.equal(rows[0].source, 'instagram');
});

test('stats: visitors, registrations, customers, orders, delivery split, top products and comparison with the previous period', async t => {
  const h = await using(t);
  await hit(h, randomUUID()); await hit(h, randomUUID());
  await order(h, '+998901000001'); h.advance(61); await order(h, '+998901000002');
  const a = await staffClient(h, 'admin');
  const day = dayOf(h.now());
  const r = await a.request(`/admin/stats?from=${day}&to=${day}`);
  assert.equal(r.status, 200);
  assert.equal(r.data.current.visitors, 2); assert.equal(r.data.current.registrations, 2); assert.equal(r.data.current.customers, 2);
  assert.equal(r.data.current.orders, 2); assert.equal(r.data.current.revenue, 2500000); assert.equal(r.data.current.avgCheck, 1250000); assert.equal(r.data.current.conversion, 100);
  assert.deepEqual(r.data.receive, { pickup: 2, courier: 0 });
  assert.equal(r.data.top[0].article, 'R-100'); assert.equal(r.data.top[0].qty, 2);
  assert.equal(r.data.previous.orders, 0); assert.equal(r.data.daily.length, 1);
  const op = await staffClient(h, 'operator');
  assert.equal((await op.request(`/admin/stats?from=${day}&to=${day}`)).status, 403);
});

test('banners: content manager uploads an image and creates a banner; the site shows it only within its dates and languages', async t => {
  const h = await using(t), files = new Map();
  h.env.UPLOADS = { put: async (path, bytes) => { files.set(path, bytes); } };
  const cm = await staffClient(h, 'content');
  assert.equal((await cm.request('/admin/orders')).status, 403);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2, 3]);
  const up = await cm.request('/admin/uploads', webp);
  assert.equal(up.status, 201); assert.match(up.data.upload.path, /^uploads\/banners\/\d{4}-\d{2}\/[0-9a-f-]+\.webp$/); assert.ok(files.has(up.data.upload.path));
  assert.equal((await cm.request('/admin/uploads', new Uint8Array([0x3c, 0x3f, 0x70, 0x68, 0x70]))).status, 415);
  const body = { slot: 'hero', content: { ru: { title: 'Скидка 20%', text: '', button: 'Смотреть' } }, langs: ['ru'], link: 'catalog.html#rings',
    imageDesktop: up.data.upload.path, startsAt: h.now() + 3600, endsAt: h.now() + 7200 };
  assert.equal((await cm.request('/admin/banners', { ...body, link: 'javascript:alert(1)' })).data.error.code, 'BANNER_LINK_INVALID');
  assert.equal((await cm.request('/admin/banners', { ...body, imageDesktop: '../../etc/passwd' })).data.error.code, 'BANNER_INVALID');
  const created = await cm.request('/admin/banners', body);
  assert.equal(created.status, 201);
  const site = async () => (await h.handler(new Request('https://shop.test/api/banners'), h.env, { waitUntil() {} })).json();
  assert.equal((await site()).banners.length, 0, 'not before the start date');
  h.advance(3700);
  const shown = await site(); assert.equal(shown.banners.length, 1); assert.deepEqual(shown.banners[0].langs, ['ru']);
  h.advance(4000); assert.equal((await site()).banners.length, 0, 'gone after the end date');
  const cm2 = await staffClient(h, 'content'); // прошлый вход истёк за 2 часа без действий
  assert.equal((await cm2.request('/admin/banners/' + created.data.banner.id, { delete: true }, { method: 'PUT' })).status, 200);
  assert.equal((await cm2.request('/admin/banners')).data.banners.length, 0);
  const a = await staffClient(h, 'admin');
  assert.ok((await a.request('/admin/audit')).data.entries.some(e => e.action === 'banner_deleted'));
});

test('clients: admin sees customers with order counts and a client card; operators cannot', async t => {
  const h = await using(t); const o = await order(h, '+998901000009');
  const a = await staffClient(h, 'admin');
  const list = await a.request('/admin/clients?q=1000009');
  assert.equal(list.data.clients.length, 1); assert.equal(list.data.clients[0].orders, 1); assert.equal(list.data.clients[0].sum, 1250000);
  const card = await a.request('/admin/clients/' + list.data.clients[0].id);
  assert.equal(card.data.orders[0].number, o.number);
  const op = await staffClient(h, 'operator');
  assert.equal((await op.request('/admin/clients')).status, 403);
});
