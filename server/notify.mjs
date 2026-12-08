// SOFIZAR — уведомления сотрудникам в Telegram (бот). Сообщения сначала пишутся в очередь в той же транзакции,
// что и событие, а отправляются фоновой задачей — так уведомление не теряется и не дублируется.
// В сообщении только номер заказа, сумма и способ получения — без телефона и адреса клиента.
export const notifyStmt = (env, channel, text, id, now) => env.DB.prepare(`INSERT OR IGNORE INTO notify_outbox(id,channel,text,created_at) VALUES (?,?,?,?)`)
  .bind(id, channel, text, now);
export const telegramConfigured = env => !!(env.TELEGRAM_BOT_TOKEN && (env.TELEGRAM_ORDERS_CHAT || env.TELEGRAM_ALERTS_CHAT));
const money = n => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' сум';
export const newOrderText = (number, total, receive, count, preorder) =>
  `🛍 Новый заказ ${number}\n${money(total)} · ${count} шт. · ${receive === 'courier' ? 'курьер' : 'самовывоз'}${preorder ? ' · есть предзаказ' : ''}\nsofizar.uz/admin`;

export async function drainNotify(env, now) {
  // старое (например, накопилось, пока бот не был настроен) не отправляем пачкой
  await env.DB.prepare("UPDATE notify_outbox SET state='expired' WHERE state='pending' AND created_at<?").bind(now - 6 * 3600).run();
  if (!telegramConfigured(env)) return { skipped: true };
  const { results } = await env.DB.prepare("SELECT * FROM notify_outbox WHERE state='pending' ORDER BY created_at LIMIT 20").all();
  let sent = 0;
  for (const row of results) {
    const chat = row.channel === 'orders' ? env.TELEGRAM_ORDERS_CHAT || env.TELEGRAM_ALERTS_CHAT : env.TELEGRAM_ALERTS_CHAT || env.TELEGRAM_ORDERS_CHAT;
    let ok = false;
    try {
      const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: row.text, disable_web_page_preview: true }), signal: AbortSignal.timeout(10000) });
      ok = res.ok;
    } catch { ok = false; }
    if (ok) { sent++; await env.DB.prepare("UPDATE notify_outbox SET state='sent',sent_at=? WHERE id=?").bind(now, row.id).run(); }
    else await env.DB.prepare("UPDATE notify_outbox SET attempts=attempts+1,state=CASE WHEN attempts>=4 THEN 'failed' ELSE 'pending' END WHERE id=?").bind(row.id).run();
  }
  return { sent };
}
