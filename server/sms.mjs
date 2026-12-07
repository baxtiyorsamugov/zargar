import { ApiError, fail, hash } from './security.mjs';
let cached = null;
let approvedTemplates = null;
export function rejectionReason(body) {
  // Match locally; return fixed categories, never provider text or arbitrary field names.
  const text = JSON.stringify(body ?? {}).toLowerCase();
  for (const [reason, pattern] of [
    ['tracking_id', /user_sms_id|user.sms.id/],
    ['recipient', /mobile_phone|phone number|номер.*телефон|телефон.*номер/],
    ['sender', /sender|nickname|\bfrom\b|отправител|альфа|никнейм/],
    ['template', /template|шаблон|shablon/],
    ['balance', /balance|баланс|insufficient|недостаточно/],
    ['quota', /limit|quota|лимит|превышен/],
    ['message', /message.*(required|invalid|empty)|текст.*(пуст|некоррект)/],
  ]) if (pattern.test(text)) return reason;
  return 'unclassified';
}
function smsFailure(stage, code, status = null, reason) {
  // Never include provider bodies, credentials, recipient, message or challenge ID in logs.
  console.warn('SOFIZAR_SMS_FAILURE', JSON.stringify({ stage, code, status, ...(reason ? { reason } : {}) }));
  return new ApiError(code, 503);
}
export const templateSignature = text => String(text || '').normalize('NFC').replace(/\s+/g, ' ').trim().replace(/\d+/g, '%d');
export function smsConfigured(env) { return !!(env.ESKIZ_EMAIL && env.ESKIZ_PASSWORD); }
export async function providerSmsId(id) {
  // Keep long application IDs out of Eskiz's bounded tracking field.
  // 52 bits fit losslessly in JSON numbers as well as in a 64-bit provider integer.
  return BigInt('0x' + (await hash(String(id))).slice(0, 13)).toString();
}
async function getToken(env, refresh = false) {
  if (!smsConfigured(env)) fail('SMS_UNAVAILABLE', 503);
  if (!refresh && cached?.email === env.ESKIZ_EMAIL && cached.expires > Date.now()) return cached.token;
  const form = new FormData();
  form.set('email', env.ESKIZ_EMAIL); form.set('password', env.ESKIZ_PASSWORD);
  let res;
  try { res = await fetch('https://notify.eskiz.uz/api/auth/login', { method: 'POST', body: form, signal: AbortSignal.timeout(12000) }); }
  catch { throw smsFailure('login_transport', 'SMS_UNAVAILABLE'); }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.data?.token) throw smsFailure('login_response', 'SMS_UNAVAILABLE', res.status);
  cached = { email: env.ESKIZ_EMAIL, token: body.data.token, expires: Date.now() + 25 * 86400000 };
  return cached.token;
}
export async function sendSms(env, phone, message, id) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const bearer = await getToken(env, attempt > 0);
    if (!approvedTemplates || approvedTemplates.email !== env.ESKIZ_EMAIL || approvedTemplates.expires <= Date.now()) {
      let response;
      try { response = await fetch('https://notify.eskiz.uz/api/user/templates', { headers: { Authorization: 'Bearer ' + bearer }, signal: AbortSignal.timeout(10000) }); }
      catch { throw smsFailure('templates_transport', 'SMS_UNAVAILABLE'); }
      if (response.status === 401) cached = null;
      const templates = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(templates?.result)) throw smsFailure('templates_response', 'SMS_UNAVAILABLE', response.status);
      approvedTemplates = { email: env.ESKIZ_EMAIL, expires: Date.now() + 300000,
        signatures: new Set(templates.result.filter(row => row.status === 'service').map(row => templateSignature(row.original_text))) };
    }
    if (!approvedTemplates.signatures.has(templateSignature(message))) throw new ApiError('SMS_TEMPLATE_PENDING', 503);
    const form = new FormData();
    form.set('mobile_phone', phone.replace(/^\+/, '')); form.set('message', message);
    form.set('from', env.ESKIZ_FROM || '4546'); form.set('user_sms_id', await providerSmsId(id));
    let res;
    try { res = await fetch('https://notify.eskiz.uz/api/message/sms/send', { method: 'POST', headers: { Authorization: 'Bearer ' + bearer }, body: form, signal: AbortSignal.timeout(15000) }); }
    catch { throw smsFailure('send_transport', 'SMS_UNCERTAIN'); }
    if (res.status === 401 && attempt === 0) continue;
    const body = await res.json().catch(() => null);
    if (!res.ok) throw smsFailure('send_response', res.status >= 500 ? 'SMS_UNCERTAIN' : 'SMS_REJECTED', res.status, rejectionReason(body));
    if (body?.status !== 'waiting' && body?.status !== 'success') throw smsFailure('send_payload', 'SMS_UNCERTAIN', res.status);
    return String(body.id || body.data?.id || id);
  }
  throw smsFailure('refresh_exhausted', 'SMS_UNAVAILABLE');
}
export const otpMessage = code => `Ваш код подтверждения на сайте sofizar.uz: ${code}`;
const statuses = {
  uz: { new: 'qabul qilindi', prep: 'tayyorlanmoqda', ready: 'olib ketishga tayyor', way: 'yetkazib berilmoqda', done: 'yakunlandi', cancelled: 'bekor qilindi', review: 'aniqlashtirish kerak. Siz bilan bogʻlanamiz' },
  ru: { new: 'принят', prep: 'готовится', ready: 'готов к выдаче', way: 'в пути', done: 'завершён', cancelled: 'отменён', review: 'требует уточнения. Мы свяжемся с вами' },
  en: { new: 'received', prep: 'being prepared', ready: 'ready for pickup', way: 'out for delivery', done: 'completed', cancelled: 'cancelled', review: 'needs confirmation. We will contact you' },
};
export function orderMessage(number, status, lang = 'uz') {
  const word = (statuses[lang] || statuses.uz)[status];
  return `SOFIZAR: ${lang === 'ru' ? 'Заказ' : lang === 'en' ? 'Order' : 'Buyurtma'} ${number} — ${word}. +998939199994`;
}
