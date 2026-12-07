import { ApiError, cookieValue, fail, hash, hmac, equal, otp, token, rate, normalizePhone, languages, profileData, sessionCookie, textField } from './security.mjs';
import { otpMessage, smsConfigured } from './sms.mjs';
export const publicUser = row => ({ id: row.id, phone: row.phone, first: row.first_name, last: row.last_name, email: row.email,
  bday: row.birthday, lang: row.language, onboardingCompleted: !!row.onboarding_completed, addresses: JSON.parse(row.addresses) });
export async function session(request, env, now, required = true) {
  const raw = cookieValue(request);
  const row = raw && /^[a-f0-9]{64}$/.test(raw) ? await env.DB.prepare(`SELECT users.*, sessions.csrf, sessions.token_hash FROM sessions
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
  const inserted = await env.DB.prepare(`INSERT INTO users(id,phone,language,created_at,updated_at) VALUES (?,?,?,?,?)
    ON CONFLICT(phone) DO NOTHING`).bind(crypto.randomUUID(), row.phone, lang, now, now).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE phone=?').bind(row.phone).first();
  const raw = token(), tokenHash = await hash(raw), csrfToken = token();
  const statements = [env.DB.prepare('INSERT INTO sessions(token_hash,user_id,csrf,expires_at,created_at) VALUES (?,?,?,?,?)').bind(tokenHash, user.id, csrfToken, now + 2592000, now)];
  const previous = cookieValue(request);
  if (previous) statements.push(env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(previous)));
  await env.DB.batch(statements);
  return { data: { user: publicUser(user), csrf: csrfToken, isNew: inserted.meta.changes === 1 }, cookie: sessionCookie(request, raw) };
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
