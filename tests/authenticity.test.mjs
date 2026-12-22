import test from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './helpers/server.mjs';
import { cleanArticle } from '../server/authenticity.mjs';
const found = { authentic: true, article: '182001963', series: '000123456', name: 'Кольцо 182001963', color: 'Красное', color_en: 'Red', color_uz: null, size: '17.5', weight: 3.25, checked_at: '2026-12-18T12:00:00+05:00' };
async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
const check = (h, article, series, options) => h.client().request('/authenticity', { article, series }, options);
test('article printed on the tag with a dash is sent to 1C without it; lettered articles stay as typed', () => {
  assert.equal(cleanArticle('18200-1816'), '182001816'); assert.equal(cleanArticle('18200 – 1816'), '182001816');
  assert.equal(cleanArticle('уд 57200600'), 'уд 57200600'); assert.equal(cleanArticle('SZ-R-01245'), 'SZ-R-01245');
});
test('genuine item: 1C is asked with cleaned values and the answer is not cached', async t => {
  const h = await using(t); h.setBilling(() => ({ status: 200, body: found }));
  const r = await check(h, ' 18200-1963 ', '000 123 456');
  assert.equal(r.status, 200); assert.equal(h.billingCalls.at(-1).path, '/authenticity?article=182001963&series=000123456');
  assert.deepEqual(r.data.color, { ru: 'Красное', en: 'Red', uz: null }); assert.equal(r.data.weight, 3.25); assert.equal(r.data.size, '17.5');
  assert.match(r.headers.get('cache-control'), /no-store/);
});
test('empty optional fields come back as null', async t => {
  const h = await using(t); h.setBilling(() => ({ status: 200, body: { ...found, size: null, weight: null } }));
  const r = await check(h, '182001963', '000123456'); assert.equal(r.data.size, null); assert.equal(r.data.weight, null);
});
test('documented refusals reach the visitor; anything unexpected is an outage, never "not found"', async t => {
  const h = await using(t); let answer; h.setBilling(() => { if (answer instanceof Error) throw answer; return answer; });
  const err = (status, code) => ({ status, body: code ? { error: { code, message: 'x' } } : null });
  for (const [given, status, code] of [[err(404, 'SERIES_NOT_FOUND'), 404, 'SERIES_NOT_FOUND'], [err(409, 'ARTICLE_MISMATCH'), 409, 'ARTICLE_MISMATCH'],
    [err(404), 503, 'SERVICE_UNAVAILABLE'], [err(401, 'UNAUTHORIZED'), 503, 'SERVICE_UNAVAILABLE'], [{ status: 200, body: { authentic: false } }, 503, 'SERVICE_UNAVAILABLE'], [new Error('timeout'), 503, 'SERVICE_UNAVAILABLE']]) {
    answer = given; const r = await check(h, '1', '2'); assert.equal(r.status, status); assert.equal(r.data.error.code, code);
  }
});
test('empty or oversized input never reaches 1C', async t => {
  const h = await using(t);
  for (const [a, s] of [['', '1'], ['1', ' '], ['-', '1'], ['1', 'x'.repeat(51)], [1, 2]]) assert.equal((await check(h, a, s)).data.error.code, 'INVALID_PARAMETER');
  assert.equal(h.billingCalls.length, 0);
});
test('at most 10 checks a minute per visitor; other sites cannot call it', async t => {
  const h = await using(t); h.setBilling(() => ({ status: 200, body: found }));
  for (let i = 0; i < 10; i++) assert.equal((await check(h, '1', '2')).status, 200);
  const blocked = await check(h, '1', '2'); assert.equal(blocked.status, 429); assert.ok(blocked.data.error.retryAfter > 0);
  assert.equal((await check(h, '1', '2', { ip: '192.0.2.9' })).status, 200);
  h.advance(61); assert.equal((await check(h, '1', '2')).status, 200);
  assert.equal((await check(h, '1', '2', { ip: '192.0.2.10', headers: { Origin: 'https://evil.test' } })).status, 403);
});
