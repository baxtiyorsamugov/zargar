// Покупатели: первый вход по SMS → пароль; дальше вход по номеру и паролю; «забыли пароль» — через SMS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './helpers/server.mjs';

async function using(t) { const h = await harness(); t.after(() => h.close()); return h; }
const PHONE = '+998901234500';

test('first login by SMS sets a password; next login by phone and password without SMS', async t => {
  const h = await using(t);
  const c = h.client();
  assert.equal((await c.request('/auth/check', { phone: PHONE })).data.method, 'sms');
  const first = await c.login(PHONE);
  assert.equal(first.data.user.hasPassword, false);
  assert.equal((await c.request('/auth/password', { password: '1234567' })).data.error.code, 'PASSWORD_WEAK');
  assert.equal((await c.request('/auth/password', { password: '901234500' })).data.error.code, 'PASSWORD_WEAK');
  const set = await c.request('/auth/password', { password: 'Sofizar-2026' });
  assert.equal(set.status, 200, JSON.stringify(set.data)); assert.equal(set.data.user.hasPassword, true);
  // пароль задан — сменить без старого больше нельзя (сессия уже не «свежая по SMS»)
  assert.equal((await c.request('/auth/password', { password: 'Another-pass-1' })).status, 401);
  const sms = h.messages.length;
  const other = h.client();
  assert.equal((await other.request('/auth/check', { phone: '+998 90 123 45 00' })).data.method, 'password');
  assert.equal((await other.request('/auth/login', { phone: PHONE, password: 'wrong-password' })).data.error.code, 'PASSWORD_INVALID');
  const ok = await other.request('/auth/login', { phone: '90 123 45 00', password: 'Sofizar-2026', lang: 'ru' });
  assert.equal(ok.status, 200, JSON.stringify(ok.data)); assert.equal(ok.data.user.phone, PHONE);
  assert.equal(h.messages.length, sms, 'no SMS for a password login');
  assert.equal((await other.request('/session')).data.user.phone, PHONE);
});

test('unknown number and attempt limit: same error, then 5 tries per 15 minutes', async t => {
  const h = await using(t);
  const c = h.client();
  assert.equal((await c.request('/auth/login', { phone: '+998901111111', password: 'whatever-1' })).data.error.code, 'PASSWORD_INVALID');
  const d = h.client(); await d.login(PHONE); await d.request('/auth/password', { password: 'Sofizar-2026' });
  for (let i = 0; i < 5; i++) await c.request('/auth/login', { phone: PHONE, password: 'bad-' + i });
  assert.equal((await c.request('/auth/login', { phone: PHONE, password: 'Sofizar-2026' })).status, 429);
  h.advance(901);
  assert.equal((await c.request('/auth/login', { phone: PHONE, password: 'Sofizar-2026' })).status, 200);
});

test('forgot password: SMS login allows a new password without the old one and signs out other devices', async t => {
  const h = await using(t);
  const a = h.client(); await a.login(PHONE); await a.request('/auth/password', { password: 'Sofizar-2026' });
  h.advance(61); // пауза между SMS на один номер
  const b = h.client(); await b.login(PHONE); // «забыли пароль»: вход по SMS
  const reset = await b.request('/auth/password', { password: 'New-secret-77' });
  assert.equal(reset.status, 200, JSON.stringify(reset.data));
  assert.equal((await a.request('/session')).data.user, null, 'other device signed out');
  assert.equal((await h.client().request('/auth/login', { phone: PHONE, password: 'Sofizar-2026' })).status, 401);
  assert.equal((await h.client().request('/auth/login', { phone: PHONE, password: 'New-secret-77' })).status, 200);
  // через 15 минут после SMS без старого пароля сменить нельзя, со старым — можно
  h.advance(901);
  assert.equal((await b.request('/auth/password', { password: 'Third-secret-9' })).status, 401);
  assert.equal((await b.request('/auth/password', { password: 'Third-secret-9', current: 'New-secret-77' })).status, 200);
});
