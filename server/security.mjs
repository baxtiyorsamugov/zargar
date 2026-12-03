export class ApiError extends Error {
  constructor(code, status = 400, retryAfter) { super(code); Object.assign(this, { code, status, retryAfter }); }
}
export const fail = (code, status, retryAfter) => { throw new ApiError(code, status, retryAfter); };
export const languages = new Set(['uz', 'ru', 'en']);
export function normalizePhone(value) {
  let digits = String(value || '').replace(/[\s()+-]/g, '');
  if (/^\d{9}$/.test(digits)) digits = '998' + digits;
  if (!/^998[1-9]\d{8}$/.test(digits)) fail('PHONE_INVALID');
  return '+' + digits;
}
export const token = () => [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');
export async function hash(value) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(x => x.toString(16).padStart(2, '0')).join('');
}
export async function hmac(secret, value) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)))].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function equal(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) difference |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return difference === 0;
}
export function otp() {
  const a = new Uint32Array(1);
  do { crypto.getRandomValues(a); } while (a[0] >= 4294000000);
  return String(a[0] % 1000000).padStart(6, '0');
}
export async function jsonBody(request, max = 24000) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) fail('JSON_REQUIRED', 415);
  const reader = request.body?.getReader();
  if (!reader) fail('JSON_INVALID');
  let length = 0, text = '', decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > max) { await reader.cancel(); fail('BODY_TOO_LARGE', 413); }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const body = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('JSON_INVALID');
    return body;
  } catch { fail('JSON_INVALID'); }
}
export function requireOrigin(request) {
  if (request.headers.get('origin') !== new URL(request.url).origin || request.headers.get('x-sz-request') !== '1') fail('ORIGIN_REJECTED', 403);
}
export const cookieName = request => new URL(request.url).protocol === 'https:' ? '__Host-sz-session' : 'sz-session';
export function cookieValue(request) {
  const name = cookieName(request);
  return (request.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='))?.slice(name.length + 1) || '';
}
export function sessionCookie(request, value, age = 2592000) {
  return `${cookieName(request)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export async function rate(db, key, limit, seconds, now) {
  const row = await db.prepare(`INSERT INTO rate_limits(key,count,expires_at) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,
    expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING count,expires_at`).bind(key, now + seconds, now, now).first();
  if (row.count > limit) fail('RATE_LIMIT', 429, Math.max(1, row.expires_at - now));
}
export function textField(value, max, code = 'PROFILE_INVALID') {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u001f\u007f]/.test(value)) fail(code);
  return value.trim();
}
export function profileData(body) {
  const first = textField(body.first, 70), last = textField(body.last, 70);
  const email = textField(body.email, 150), bday = textField(body.bday, 10);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('EMAIL_INVALID');
  if (bday && (!/^\d{4}-\d{2}-\d{2}$/.test(bday) || !Number.isFinite(Date.parse(bday)) || new Date(bday).toISOString().slice(0, 10) !== bday || bday > new Date().toISOString().slice(0, 10) || bday < '1900-01-01')) fail('BIRTHDAY_INVALID');
  return { first, last, email, bday, lang: languages.has(body.lang) ? body.lang : 'uz' };
}
