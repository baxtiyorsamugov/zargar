import { ApiError, cookieValue, fail, hash, hmac, equal, otp, token, rate, normalizePhone, languages, profileData, sessionCookie, textField } from './security.mjs';
import { otpMessage, smsConfigured } from './sms.mjs';
import { hashPassword, checkPassword } from './passwords.mjs';
export const publicUser = row => ({ id: row.id, phone: row.phone, first: row.first_name, last: row.last_name, email: row.email,
  bday: row.birthday, lang: row.language, onboardingCompleted: !!row.onboarding_completed, addresses: JSON.parse(row.addresses), vip: !!row.vip_counterparty_id, hasPassword: !!row.password_hash });
export async function session(request, env, now, required = true) {
  const raw = cookieValue(request);
  const row = raw && /^[a-f0-9]{64}$/.test(raw) ? await env.DB.prepare(`SELECT users.*, sessions.csrf, sessions.token_hash, sessions.via AS session_via, sessions.created_at AS session_at FROM sessions
    JOIN users ON users.id=sessions.user_id WHERE token_hash=? AND expires_at>?`).bind(await hash(raw), now).first() : null;
  if (!row && required) fail('AUTH_REQUIRED', 401);
  return row || null;
}
export function csrf(request, user) {
  if (!equal(request.headers.get('x-csrf-token'), user.csrf)) fail('CSRF_REJECTED', 403);
}
export async function requestCode(request, env, body, now, send) {
  if (!smsConfigured(env)) fail('SMS_UNAVAILABLE', 503);
  const phone = normalizePhone(body.phone), lang = languages.has(body.lang) ? body.lang : 'uz';
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const pkey = await hmac(env.AUTH_SECRET, phone), ikey = await hmac(env.AUTH_SECRET, ip);
  await rate(env.DB, 'ip:' + ikey, 20, 600, now);
  await rate(env.DB, 'phone:' + pkey, 5, 3600, now);
  await rate(env.DB, 'cooldown:' + pkey, 1, 60, now);
  await rate(env.DB, 'sms-day:' + Math.floor(now / 86400), Number(env.SMS_DAILY_LIMIT) || 200, 86400, now);
  if (env.TURNSTILE_SECRET) {
    if (typeof body.turnstile !== 'string' || body.turnstile.length > 2048) fail('CAPTCHA_REQUIRED', 403);
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: body.turnstile, remoteip: ip }), signal: AbortSignal.timeout(10000),
    }).then(r => r.json());
    if (!verification.success || verification.hostname !== new URL(request.url).hostname || verification.action !== 'sms-login') fail('CAPTCHA_REQUIRED', 403);
  }
  const id = crypto.randomUUID(), code = otp(), digest = await hmac(env.AUTH_SECRET, `${id}:${phone}:${code}`);
  await env.DB.batch([
    env.DB.prepare('UPDATE otp_challenges SET consumed_at=? WHERE phone=? AND consumed_at IS NULL').bind(now, phone),
    env.DB.prepare('INSERT INTO otp_challenges(id,phone,code_hash,expires_at,created_at) VALUES (?,?,?,?,?)').bind(id, phone, digest, now + 300, now),
  ]);
  let smsPending = false;
  try { await send(env, phone, otpMessage(code), id); }
  catch (error) {
    console.warn('SOFIZAR_OTP_SEND_FAILURE', error instanceof ApiError ? error.code : 'UNKNOWN');
    // The gateway may have accepted a request whose response timed out. Keep that code usable.
    if (error.code === 'SMS_UNCERTAIN') smsPending = true;
    else { await env.DB.prepare('DELETE FROM otp_challenges WHERE id=?').bind(id).run(); fail('SMS_UNAVAILABLE', 503, 60); }
  }
  await env.DB.prepare('UPDATE otp_challenges SET sent=1 WHERE id=?').bind(id).run();
  return { challengeId: id, retryAfter: 60, expiresIn: 300, phone, lang, smsPending };
}
export async function verifyCode(request, env, body, now) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  await rate(env.DB, 'verify:' + await hmac(env.AUTH_SECRET, ip), 60, 600, now);
  if (!/^[\da-f-]{36}$/.test(body.challengeId || '') || !/^\d{6}$/.test(body.code || '')) fail('CODE_INVALID');
  const row = await env.DB.prepare(`UPDATE otp_challenges SET attempts=attempts+1
    WHERE id=? AND sent=1 AND consumed_at IS NULL AND expires_at>? AND attempts<5 RETURNING *`).bind(body.challengeId, now).first();
  if (!row) fail('CODE_EXPIRED');
  if (!equal(row.code_hash, await hmac(env.AUTH_SECRET, `${row.id}:${row.phone}:${body.code}`))) fail('CODE_INVALID');
  const consumed = await env.DB.prepare('UPDATE otp_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL RETURNING id').bind(now, row.id).first();
  if (!consumed) fail('CODE_EXPIRED');
  const lang = languages.has(body.lang) ? body.lang : 'uz';
  return startSession(request, env, row.phone, lang, now, null, 'sms');
}
// Пользователь по телефону (создаётся при первом входе) и новая сессия; прежняя сессия браузера закрывается.
async function startSession(request, env, phone, lang, now, vipId, via) {
  const inserted = await env.DB.prepare(`INSERT INTO users(id,phone,language,created_at,updated_at) VALUES (?,?,?,?,?)
    ON CONFLICT(phone) DO NOTHING`).bind(crypto.randomUUID(), phone, lang, now, now).run();
  if (vipId) await env.DB.prepare('UPDATE users SET vip_counterparty_id=?,updated_at=? WHERE phone=?').bind(vipId, now, phone).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE phone=?').bind(phone).first();
  const raw = token(), tokenHash = await hash(raw), csrfToken = token();
  const statements = [env.DB.prepare('INSERT INTO sessions(token_hash,user_id,csrf,expires_at,created_at,via) VALUES (?,?,?,?,?,?)').bind(tokenHash, user.id, csrfToken, now + 2592000, now, via || null)];
  const previous = cookieValue(request);
  if (previous) statements.push(env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(previous)));
  await env.DB.batch(statements);
  return { data: { user: publicUser(user), csrf: csrfToken, isNew: inserted.meta.changes === 1 }, cookie: sessionCookie(request, raw) };
}

// ---------- Покупатели: телефон + пароль ----------
// Первый вход и «забыли пароль» — по SMS (requestCode/verifyCode), после SMS покупатель задаёт пароль,
// дальше входит по номеру и паролю без SMS.
const ipKey = async (request, env) => hmac(env.AUTH_SECRET, request.headers.get('cf-connecting-ip') || 'local');
// Какой способ входа показать для номера: пароль или SMS
export async function loginMethod(request, env, body, now) {
  await rate(env.DB, 'check:' + await ipKey(request, env), 30, 600, now);
  const phone = normalizePhone(body.phone);
  const row = await env.DB.prepare('SELECT password_hash FROM users WHERE phone=?').bind(phone).first();
  return { phone, method: row?.password_hash ? 'password' : 'sms' };
}
export async function passwordLogin(request, env, body, now) {
  await rate(env.DB, 'pw-ip:' + await ipKey(request, env), 30, 600, now);
  const phone = normalizePhone(body.phone);
  // 5 попыток на номер за 15 минут, потом — подождать или войти по SMS
  await rate(env.DB, 'pw-phone:' + await hmac(env.AUTH_SECRET, phone), 5, 900, now);
  const row = await env.DB.prepare('SELECT password_hash FROM users WHERE phone=?').bind(phone).first();
  if (!row?.password_hash || !await checkPassword(body.password, row.password_hash)) fail('PASSWORD_INVALID', 401);
  const lang = languages.has(body.lang) ? body.lang : 'uz';
  return startSession(request, env, phone, lang, now, null, 'password');
}
// Задать или сменить пароль. Без старого пароля — только если пароля ещё нет или вход был по SMS не больше 15 минут назад.
export async function setPassword(request, env, user, body, now) {
  const fresh = user.session_via === 'sms' && now - Number(user.session_at) <= 900;
  if (user.password_hash && !fresh) {
    await rate(env.DB, 'pw-change:' + user.id, 5, 900, now);
    if (!await checkPassword(body.current, user.password_hash)) fail('PASSWORD_INVALID', 401);
  }
  const password = body.password;
  if (typeof password !== 'string' || password.length < 8 || password.length > 128 || !/\D/.test(password) && password.length < 12) fail('PASSWORD_WEAK');
  if (password.replace(/\D/g, '') === user.phone.replace(/\D/g, '').slice(-password.length) && /^\d+$/.test(password)) fail('PASSWORD_WEAK');
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET password_hash=?,password_set_at=?,updated_at=? WHERE id=?').bind(await hashPassword(password), now, now, user.id),
    // остальные сессии этого покупателя закрываются: новый пароль — новый вход на других устройствах
    env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').bind(user.id, user.token_hash),
    env.DB.prepare("UPDATE sessions SET via='password' WHERE token_hash=?").bind(user.token_hash),
  ]);
  return { user: publicUser({ ...user, password_hash: 'set' }) };
}

// ---------- VIP-клиенты 1С: вход по логину и паролю из GET /v2/vip-clients ----------
// Пароли сайт не хранит: при каждом входе спрашивает 1С. Телефон берётся из 1С — на него идут SMS о заказах.
export async function vipLogin(request, env, body, now, callBilling) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  await rate(env.DB, 'vip-ip:' + await hmac(env.AUTH_SECRET, ip), 20, 600, now);
  const login = textField(body.login, 100, 'VIP_INVALID'), password = typeof body.password === 'string' ? body.password : '';
  if (!login || !password || password.length > 200) fail('VIP_INVALID', 401);
  await rate(env.DB, 'vip-login:' + await hmac(env.AUTH_SECRET, login.toLowerCase()), 5, 900, now);
  let response;
  try { response = await callBilling(env, '/vip-clients?login=' + encodeURIComponent(login)); }
  catch { fail('VIP_UNAVAILABLE', 503); }
  if (response.status !== 200 || !Array.isArray(response.body?.items)) fail('VIP_UNAVAILABLE', 503);
  const client = response.body.items.find(c => String(c.login || '').toLowerCase() === login.toLowerCase());
  // сравнение хэшей — за одинаковое время, независимо от того, где не совпало
  const ok = equal(await hash('vip:' + (client ? String(client.password ?? '') : token())), await hash('vip:' + password));
  if (!client || !ok || !/^[0-9a-f-]{36}$/i.test(client.counterparty_id || '')) fail('VIP_INVALID', 401);
  let phone;
  try { phone = normalizePhone(client.phone); } catch { fail('VIP_NO_PHONE', 422); }
  const lang = languages.has(body.lang) ? body.lang : 'uz';
  return startSession(request, env, phone, lang, now, client.counterparty_id, 'vip');
}
// Раз в час: клиента, которого нет в списке 1С, больше нет среди VIP — снимаем отметку и закрываем его сессии.
export async function syncVip(env, now, callBilling) {
  const last = await env.DB.prepare("SELECT value FROM kv WHERE key='vip_sync_at'").first();
  if (last && now - Number(last.value) < 3600) return;
  await env.DB.prepare("INSERT INTO kv(key,value,updated_at) VALUES ('vip_sync_at',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(String(now), now).run();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE vip_counterparty_id IS NOT NULL').first();
  if (!n) return;
  const response = await callBilling(env, '/vip-clients');
  if (response.status !== 200 || !Array.isArray(response.body?.items)) return; // 1С недоступна — ничего не трогаем
  const ids = JSON.stringify(response.body.items.map(c => String(c.counterparty_id || '').toLowerCase()).filter(Boolean));
  const gone = `SELECT id FROM users WHERE vip_counterparty_id IS NOT NULL AND lower(vip_counterparty_id) NOT IN (SELECT value FROM json_each(?))`;
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM sessions WHERE user_id IN (${gone})`).bind(ids),
    env.DB.prepare(`UPDATE users SET vip_counterparty_id=NULL,updated_at=? WHERE id IN (${gone})`).bind(now, ids),
  ]);
}
export async function updateProfile(env, user, body, now) {
  const p = profileData(body);
  let addresses = JSON.parse(user.addresses);
  if (body.addresses !== undefined) {
    if (!Array.isArray(body.addresses) || body.addresses.length > 10) fail('ADDRESS_INVALID');
    addresses = body.addresses.map((a, i) => ({ title: textField(a.title, 70, 'ADDRESS_INVALID'), text: textField(a.text, 400, 'ADDRESS_INVALID'), main: i === 0 }));
    if (addresses.some(a => !a.text)) fail('ADDRESS_INVALID');
  }
  const row = await env.DB.prepare(`UPDATE users SET first_name=?,last_name=?,email=?,birthday=?,language=?,addresses=?,
    onboarding_completed=1,updated_at=? WHERE id=? RETURNING *`).bind(p.first, p.last, p.email, p.bday, p.lang, JSON.stringify(addresses), now, user.id).first();
  return publicUser(row);
}
