import { fail, hmac, rate, textField } from './security.mjs';
// На бирке артикул напечатан с дефисом (18200-1816), в 1С он хранится без него (182001816).
// Буквенные артикулы («уд 57200600») отправляем как есть: регистр и пробелы по краям 1С не учитывает сама.
export const cleanArticle = value => /^[\d\s\-‐-―−]+$/.test(value) ? value.replace(/\D/g, '') : value;
const text = value => typeof value === 'string' && value.trim() ? value.trim().slice(0, 200) : null;
export async function checkAuthenticity(request, env, body, now, callBilling) {
  const article = cleanArticle(textField(body.article, 50, 'INVALID_PARAMETER'));
  const series = textField(body.series, 50, 'INVALID_PARAMETER').replace(/\s/g, '');
  if (!article || !series) fail('INVALID_PARAMETER');
  // Требование 1С: не больше 10 проверок в минуту с одного посетителя, чтобы серии нельзя было перебирать.
  await rate(env.DB, 'authenticity:' + await hmac(env.AUTH_SECRET, request.headers.get('cf-connecting-ip') || 'local'), 10, 60, now);
  let result;
  try { result = await callBilling(env, `/authenticity?article=${encodeURIComponent(article)}&series=${encodeURIComponent(series)}`, undefined, 12000); }
  catch { fail('SERVICE_UNAVAILABLE', 503); }
  const data = result.body, code = data?.error?.code;
  // Ответ «не найдено» показываем, только если его дала сама проверка: 404 без кода — это сбой или неопубликованный метод,
  // и покупателю с настоящим изделием нельзя говорить, что его нет.
  if (result.status === 404 && code === 'SERIES_NOT_FOUND') fail('SERIES_NOT_FOUND', 404);
  if (result.status === 409 && code === 'ARTICLE_MISMATCH') fail('ARTICLE_MISMATCH', 409);
  if (result.status === 400 && code === 'INVALID_PARAMETER') fail('INVALID_PARAMETER');
  if (result.status !== 200 || data?.authentic !== true) {
    console.warn('SOFIZAR_AUTHENTICITY_FAILURE', result.status);
    fail('SERVICE_UNAVAILABLE', 503);
  }
  return { authentic: true, article: text(data.article) || article, series: text(data.series) || series, name: text(data.name),
    color: { ru: text(data.color), en: text(data.color_en), uz: text(data.color_uz) },
    size: data.size == null ? null : text(String(data.size)), weight: Number(data.weight) > 0 ? Number(data.weight) : null, checkedAt: text(data.checked_at) };
}
