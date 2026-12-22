import { fail, token } from './security.mjs';
import { refreshOrderStatus, setPartStatus, expireUnpaid, STATUSES } from './orders.mjs';
import { drainNotify, notifyStmt } from './notify.mjs';
import { syncVip } from './auth.mjs';
// Статусы заказа API 1С v2 → статусы сайта. returned (возврат) не меняет статус сайта: виден в админке.
export const BILLING_STATUS = { accepted: 'new', awaiting_payment: 'new', paid: 'new', created: 'prep', assembling: 'prep',
  ready_for_pickup: 'ready', in_delivery: 'way', completed: 'done', cancelled: 'cancelled', rejected: 'review' };
export async function billing(env, path, body, timeout = 8000) {
  const base = env.ORDER_API_URL?.replace(/\/+$/, '');
  if (!base || !env.ORDER_API_USER || !env.ORDER_API_PASSWORD || !env.ORDER_API_TOKEN) fail('BILLING_UNAVAILABLE', 503);
  if (new URL(base).protocol !== 'https:') fail('BILLING_HTTPS_REQUIRED', 503);
  const basic = btoa(String.fromCharCode(...new TextEncoder().encode(`${env.ORDER_API_USER}:${env.ORDER_API_PASSWORD}`)));
  const response = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: {
    Authorization: 'Basic ' + basic, 'X-API-Token': env.ORDER_API_TOKEN, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json; charset=utf-8' } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(timeout) });
  const data = await response.json().catch(() => null);
  return { status: response.status, body: data };
}
export async function drainSms(env, now, send, limit = 3) {
  const { results } = await env.DB.prepare(`SELECT * FROM sms_outbox s WHERE state='pending' AND next_attempt<=? AND lease_until<=?
    AND NOT EXISTS(SELECT 1 FROM sms_outbox older WHERE older.order_id=s.order_id AND older.sequence<s.sequence AND older.state IN ('pending','sending'))
    ORDER BY created_at,sequence,id LIMIT ?`).bind(now, now, limit).all();
  for (const row of results) {
    const claimed = await env.DB.prepare(`UPDATE sms_outbox SET state='sending',attempts=attempts+1,lease_until=?
      WHERE id=? AND state='pending' AND lease_until<=? RETURNING id`).bind(now + 120, row.id, now).first();
    if (!claimed) continue;
    try {
      const providerId = await send(env, row.phone, row.message, row.id);
      await env.DB.prepare(`UPDATE sms_outbox SET state='sent',provider_id=?,sent_at=?,lease_until=0,last_error=NULL WHERE id=?`).bind(providerId, now, row.id).run();
    } catch (error) {
      // A timeout can mean Eskiz accepted the SMS. Never blindly send it a second time.
      const uncertain = !error.code || error.code === 'SMS_UNCERTAIN';
      const awaitingTemplate = error.code === 'SMS_TEMPLATE_PENDING';
      const state = awaitingTemplate ? 'pending' : uncertain ? 'uncertain' : row.attempts >= 4 ? 'failed' : 'pending';
      await env.DB.prepare('UPDATE sms_outbox SET state=?,next_attempt=?,attempts=attempts-?,lease_until=0,last_error=? WHERE id=?')
        .bind(state, now + (awaitingTemplate ? 300 : Math.min(3600, 60 * 2 ** row.attempts)), awaitingTemplate ? 1 : 0, error.code || 'SMS_UNCERTAIN', row.id).run();
    }
  }
}
export async function tick(env, now, send, callBilling = billing) {
  const owner = token();
  const lock = await env.DB.prepare(`INSERT INTO job_locks(name,owner,expires_at) VALUES ('tick',?,?)
    ON CONFLICT(name) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at WHERE job_locks.expires_at<=? RETURNING owner`).bind(owner, now + 240, now).first();
  if (!lock || lock.owner !== owner) return { busy: true };
  try {
    // A process may have died after sending. Keep these for provider reconciliation, not automatic resend.
    await env.DB.prepare("UPDATE sms_outbox SET state='uncertain',last_error='SEND_INTERRUPTED' WHERE state='sending' AND lease_until<?").bind(now).run();
    await expireUnpaid(env, now);
    if (env.ORDER_API_URL) {
      const { results: parts } = await env.DB.prepare(`SELECT * FROM order_parts WHERE next_attempt<=? AND lease_until<=?
        AND status NOT IN ('done','cancelled','review')
        AND EXISTS(SELECT 1 FROM orders o WHERE o.id=order_parts.order_id AND o.paid_at IS NOT NULL) ORDER BY next_attempt LIMIT 3`).bind(now, now).all();
      for (const part of parts) {
        await env.DB.prepare('UPDATE order_parts SET lease_until=? WHERE id=?').bind(now + 90, part.id).run();
        try {
          const response = await callBilling(env, '/orders' + (part.submitted ? '/' + encodeURIComponent(part.id) : ''), part.submitted ? undefined : JSON.parse(part.payload));
          if ([200, 201].includes(response.status)) {
            await env.DB.prepare('UPDATE order_parts SET submitted=1,attempts=0,next_attempt=?,lease_until=0,last_error=NULL WHERE id=?').bind(now + 120, part.id).run();
            const data = response.body?.data ?? response.body ?? {};
            const raw = data.status;
            // номер документа приходит со статусом created и дальше сохраняется в заказе Billing
            await env.DB.prepare('UPDATE order_parts SET billing_status=?,document_number=COALESCE(?,document_number),billing_message=? WHERE id=?')
              .bind(typeof raw === 'string' ? raw.slice(0, 40) : null, typeof data.document_number === 'string' ? data.document_number.slice(0, 60) : null,
                typeof data.message === 'string' ? data.message.slice(0, 500) : null, part.id).run();
            let mapping = {}; try { mapping = JSON.parse(env.BILLING_STATUS_MAP || '{}'); } catch { /* Unknown statuses stay unchanged. */ }
            const status = mapping[raw] || BILLING_STATUS[raw] || raw;
            if (status === 'review') {
              // rejected: учётная база не приняла заказ, причина — в message
              await env.DB.batch([
                env.DB.prepare("UPDATE order_parts SET status='review',last_error=?,error_detail=? WHERE id=? AND status<>'review'").bind('BILLING_REJECTED', JSON.stringify({ status: raw, message: data.message ?? null }).slice(0, 2000), part.id),
                notifyStmt(env, 'alerts', `⚠️ 1С отклонила заказ ${part.id}${data.message ? ': ' + String(data.message).slice(0, 200) : ''}. Проверьте в sofizar.uz/admin → «Проблемные заказы».`, part.id + ':rejected', now),
              ]);
              await refreshOrderStatus(env, part.order_id, now);
            // В v2 version — версия данных заказа (растёт при PATCH), а не статуса: статус сверяем без неё,
            // назад по цепочке он всё равно не откатится.
            } else if (STATUSES.includes(status)) await setPartStatus(env, part, status, 0, now, true);
          } else if ([400, 409, 422].includes(response.status)) {
            // ответ 1С сохраняем для админки (какой позиции не хватает и т.п.), без данных клиента
            const detail = response.body == null ? null : JSON.stringify(response.body).slice(0, 2000);
            await env.DB.batch([
              env.DB.prepare("UPDATE order_parts SET status='review',lease_until=0,last_error=?,error_detail=? WHERE id=?").bind('BILLING_' + response.status, detail, part.id),
              notifyStmt(env, 'alerts', `⚠️ 1С не приняла заказ ${part.id} (ответ ${response.status}). Проверьте в sofizar.uz/admin → «Проблемные заказы».`, part.id + ':review:' + now, now),
            ]);
            await refreshOrderStatus(env, part.order_id, now);
          } else throw new Error('BILLING_' + response.status);
        } catch {
          // Same part ID is always reused: a retry after an ambiguous 1C response is idempotent.
          await env.DB.prepare('UPDATE order_parts SET attempts=attempts+1,next_attempt=?,lease_until=0,last_error=? WHERE id=?')
            .bind(now + Math.min(3600, 60 * 2 ** Math.min(part.attempts, 6)), 'BILLING_RETRY', part.id).run();
        }
      }
    }
    if (env.ORDER_API_URL) await syncVip(env, now, callBilling).catch(() => null);
    // Repair a transition interrupted between the provider update and aggregate/outbox update.
    const { results: active } = await env.DB.prepare("SELECT id FROM orders WHERE status NOT IN ('done','cancelled') ORDER BY updated_at LIMIT 100").all();
    for (const order of active) await refreshOrderStatus(env, order.id, now);
    await drainSms(env, now, send);
    await drainNotify(env, now).catch(() => null);
    await env.DB.prepare('INSERT INTO kv(key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at').bind('tick_at', String(now), now).run();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now),
      env.DB.prepare('DELETE FROM otp_challenges WHERE expires_at<?').bind(now - 3600),
      env.DB.prepare('DELETE FROM staff_sessions WHERE expires_at<?').bind(now),
      env.DB.prepare('DELETE FROM staff_challenges WHERE expires_at<?').bind(now - 3600),
      env.DB.prepare('DELETE FROM rate_limits WHERE expires_at<?').bind(now - 86400),
      env.DB.prepare('DELETE FROM integration_events WHERE created_at<?').bind(now - 30 * 86400),
      env.DB.prepare("DELETE FROM notify_outbox WHERE state<>'pending' AND created_at<?").bind(now - 30 * 86400),
    ]);
    return { ok: true };
  } finally { await env.DB.prepare("DELETE FROM job_locks WHERE name='tick' AND owner=?").bind(owner).run(); }
}
