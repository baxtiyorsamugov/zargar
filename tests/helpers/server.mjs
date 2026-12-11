import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { readFile } from 'node:fs/promises';
import { createHandler } from '../../server/index.mjs';
import { markPaid } from '../../server/orders.mjs';
export const product = { id: 'a1111111-1111-4111-8111-111111111111', article: 'R-100', name: 'Ring', cat: 'rings', metal: 'yellow', preorderPrice: 1100000,
  sizes: [{ size_id: 'size17', value: '17', variants: [{ weight: 2.5, stock: 3, price: 1250000 }] }], image: 'data/img/test.jpg' };
export const pendant = { ...product, id: 'b1111111-1111-4111-8111-111111111111', article: 'P-100', name: 'Pendant', cat: 'pendants',
  sizes: null, variants: [{ weight: 1.4, stock: 2, price: 1400000 }] };
export const cartBody = () => ({ items: [{ id: product.id, size: 17, weight: 2.5, type: 'stock', qty: 1 }], receive: 'pickup', address: '', comment: '', expectedTotal: 1250000 });
export async function harness() {
  // SOFIZAR_TEST_SQLITE=1 — та же проверка на SQLite-адаптере для хостинга (server/node), вместо Miniflare/D1
  let mf = null, DB;
  if (process.env.SOFIZAR_TEST_SQLITE) {
    const { openD1 } = await import('../../server/node/runtime.mjs');
    DB = openD1(':memory:'); DB.migrate(new URL('../../server/migrations/', import.meta.url).pathname);
  } else {
    mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default { fetch() { return new Response("test"); } };', compatibilityDate: '2026-11-01', d1Databases: ['DB'] }));
    DB = await mf.getD1Database('DB');
    for (const file of ['0001.sql', '0002.sql', '0003.sql', '0004.sql', '0005.sql', '0006.sql', '0007.sql']) {
      const schema = await readFile(new URL('../../server/migrations/' + file, import.meta.url), 'utf8');
      for (const sql of schema.split(';').filter(s => s.trim() && !/^\s*(--[^\n]*\n\s*)*$/.test(s))) await DB.prepare(sql).run();
    }
  }
  let now = 1800000000, smsError = null;
  const messages = [], billingCalls = [];
  let billingImpl = null;
  const autoPay = { on: true };
  const env = { DB, AUTH_SECRET: 'test-only-auth-secret-32-bytes-not-a-live-key', ESKIZ_EMAIL: 'test@example.invalid', ESKIZ_PASSWORD: 'test-only',
    PAYMENTS_ENABLED: '1', JOB_SECRET: 'test-only-job-secret-32-bytes-not-a-live-key', INTEGRATION_SECRET: 'test-only-integration-secret-32-bytes-not-a-live-key',
    ASSETS: { fetch: async () => Response.json({ products: [product, pendant] }) } };
  const send = async (_env, phone, message, id) => { messages.push({ phone, message, id }); if (smsError) throw smsError; return 'provider-' + id; };
  const handler = createHandler({ clock: () => now, send, callBilling: async (_env, path, body) => { billingCalls.push({ path, body }); if (billingImpl) return billingImpl(path, body); return { status: body ? 201 : 200, body: { status: 'prep', version: now } }; } });
  function client() {
    let cookie = '', csrf = '';
    return { get cookie() { return cookie; }, get csrf() { return csrf; }, async request(path, body, options = {}) {
      const tasks = [], method = options.method || (body === undefined ? 'GET' : 'POST');
      const response = await handler(new Request('https://shop.test/api' + path, { method, headers: { Origin: 'https://shop.test', 'X-SZ-Request': '1', 'CF-Connecting-IP': options.ip || '192.0.2.1',
        ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...options.headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), env, { waitUntil: promise => tasks.push(promise) });
      await Promise.all(tasks);
      if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
      const data = await response.json(); if (data.csrf) csrf = data.csrf;
      // заказ принимается только после оплаты: по умолчанию тест сразу «оплачивает» оформленный заказ
      if (autoPay.on && path === '/orders' && method === 'POST' && [200, 201].includes(response.status)) await markPaid(env, data.order.id, now, 'test-payment-' + data.order.id);
      return { status: response.status, headers: response.headers, data };
    }, async login(phone = '+998901234567') {
      const requested = await this.request('/auth/request', { phone, lang: 'ru' });
      if (requested.status !== 200) throw new Error(JSON.stringify(requested.data));
      const code = messages.at(-1).message.match(/\b\d{6}\b/)[0];
      const verified = await this.request('/auth/verify', { challengeId: requested.data.challengeId, code, lang: 'ru' });
      if (verified.status !== 200) throw new Error(JSON.stringify(verified.data));
      return verified;
    } };
  }
  return { DB, env, messages, billingCalls, handler, send, client, advance: seconds => { now += seconds; }, now: () => now,
    smsFailure: error => { smsError = error; }, autoPay: on => { autoPay.on = on; }, setBilling: fn => { billingImpl = fn; }, close: () => mf?.dispose() };
}
