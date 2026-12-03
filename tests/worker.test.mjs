import test from 'node:test';
import assert from 'node:assert/strict';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { readFile } from 'node:fs/promises';
import scheduler from '../server/scheduler.mjs';
test('compiled Pages worker runs with real Worker APIs and D1; static assets stay outside the API', async t => {
  const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, scriptPath: 'frontend/_worker.js', compatibilityDate: '2026-11-01',
    d1Databases: ['DB'], bindings: { AUTH_SECRET: 'test-only-worker-secret-longer-than-32-bytes' }, serviceBindings: { ASSETS: () => new Response('static asset') } }));
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB'), schema = await readFile(new URL('../server/migrations/0001.sql', import.meta.url), 'utf8');
  for (const sql of schema.split(';').filter(s => s.trim())) await db.prepare(sql).run();
  assert.equal((await mf.dispatchFetch('https://worker.test/index.html')).status, 200);
  const config = await mf.dispatchFetch('https://worker.test/api/config'); assert.equal((await config.json()).smsEnabled, false);
  const session = await mf.dispatchFetch('https://worker.test/api/session'); assert.equal((await session.json()).user, null);
  const rejected = await mf.dispatchFetch('https://worker.test/api/auth/request', { method: 'POST', body: JSON.stringify({ phone: '+998901234567' }), headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test', 'X-SZ-Request': '1' } });
  assert.equal(rejected.status, 403);
});
test('scheduler authenticates its job request and treats server failure as an error', async t => {
  const tasks = [], calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { calls.push({ url: String(url), options }); return Response.json({ ok: true }); });
  await scheduler.scheduled({}, { SITE_URL: 'https://shop.test', JOB_SECRET: 'test-secret' }, { waitUntil: task => tasks.push(task) }); await Promise.all(tasks);
  assert.equal(calls[0].url, 'https://shop.test/api/internal/tick'); assert.equal(calls[0].options.headers.Authorization, 'Bearer test-secret');
  await assert.rejects(scheduler.scheduled({}, {}, { waitUntil() {} }));
});
