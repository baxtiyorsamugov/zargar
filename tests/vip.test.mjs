import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness, cartBody, product } from './helpers/server.mjs';
const secret = { ...product, id: 'c1111111-1111-4111-8111-111111111111', article: 'VIP-1', image: 'api/vip/image/c1111111-1111-4111-8111-111111111111' };
async function using(t) {
  const h = await harness(); t.after(() => h.close());
  h.env.VIP = { catalog: async () => ({ products: [secret], slim: [{ id: secret.id, article: secret.article }] }), image: async id => id === secret.id ? new Uint8Array([255, 216]) : null };
  return h;
}
async function customer(h, phone, vip) {
  const c = h.client(); await c.login(phone);
  await c.request('/profile', { first: 'A', last: 'B', email: '', bday: '', lang: 'ru' }, { method: 'PUT' });
  if (vip) await h.DB.prepare('UPDATE users SET vip_counterparty_id=? WHERE phone=?').bind(randomUUID(), phone).run();
  return c;
}
const get = (h, path, c) => h.handler(new Request('https://shop.test/api' + path, { headers: c ? { Cookie: c.cookie } : {} }), h.env, { waitUntil() {} });
const order = c => { const b = cartBody(); b.items[0].id = secret.id; return c.request('/orders', b, { headers: { 'Idempotency-Key': randomUUID() } }); };
test('VIP-only items, photos and orders are available to a signed-in VIP client and to nobody else', async t => {
  const h = await using(t), plain = await customer(h, '+998901112233', false), vip = await customer(h, '+998904445566', true);
  for (const c of [null, plain]) {
    assert.equal(await (await get(h, '/vip/items', c)).text(), '');
    assert.equal((await get(h, '/vip/image/' + secret.id, c)).status, 404);
  }
  assert.equal((await order(plain)).data.error.code, 'CART_INVALID');
  const script = await get(h, '/vip/items', vip);
  assert.match(await script.text(), /^window\.SZ_VIP=.*VIP-1/); assert.match(script.headers.get('cache-control'), /no-store, private/);
  assert.equal((await get(h, '/vip/image/' + secret.id, vip)).headers.get('content-type'), 'image/jpeg');
  assert.match((await get(h, '/vip/image/' + secret.id, vip)).headers.get('cache-control'), /no-store/);
  assert.equal(await (await get(h, '/vip/catalog.js', vip)).text(), '', 'адрес с .js кэширует хостинг — там никогда нет данных');
  assert.equal((await get(h, '/vip/image/unknown', vip)).status, 404);
  assert.equal((await order(vip)).status, 201);
  // убрали из VIP в 1С — доступ пропадает сразу, без повторного входа
  await h.DB.prepare('UPDATE users SET vip_counterparty_id=NULL').run();
  assert.equal(await (await get(h, '/vip/items', vip)).text(), ''); assert.equal((await order(vip)).data.error.code, 'CART_INVALID');
});
test('without a VIP folder a VIP client simply sees the ordinary catalog', async t => {
  const h = await harness(); t.after(() => h.close()); const vip = await customer(h, '+998904445566', true);
  assert.equal((await get(h, '/vip/items', vip)).status, 200);
  assert.equal((await vip.request('/orders', cartBody(), { headers: { 'Idempotency-Key': randomUUID() } })).status, 201);
});
