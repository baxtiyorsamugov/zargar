// SOFIZAR — API админ-панели (этап 1): вход сотрудников, роли, заказы, проблемные заказы, сотрудники, журнал.
// Права проверяются здесь, на сервере, для каждого запроса — скрытая кнопка в интерфейсе защитой не считается.
import { fail, hash, hmac, equal, otp, token, rate, normalizePhone, textField, jsonBody, requireOrigin } from './security.mjs';
import { otpMessage, smsConfigured } from './sms.mjs';
import { refreshOrderStatus } from './orders.mjs';
import { stats } from './stats.mjs';
import { listBanners, saveBanner, uploadImage, listUploads } from './banners.mjs';
import { listProducts, saveFlags, catalogInfo } from './products.mjs';
import { telegramConfigured } from './notify.mjs';

export const ROLES = ['admin', 'operator', 'content'];
const SESSION_TTL = 12 * 3600, IDLE = 30 * 60, PBKDF2_ITERATIONS = 100000; // 100k — предел Cloudflare Workers

// ---------- пароли (PBKDF2-SHA256, соль на каждого сотрудника) ----------
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
async function derive(password, saltHex, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}
export async function hashPassword(password) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${await derive(password, salt, PBKDF2_ITERATIONS)}`;
}
async function checkPassword(password, stored) {
  const [kind, iterations, salt, digest] = String(stored || '').split('$');
  if (kind !== 'pbkdf2' || !digest) return false;
  return equal(await derive(password, salt, Number(iterations)), digest);
}
function passwordField(value) {
  if (typeof value !== 'string' || value.length < 10 || value.length > 200) fail('PASSWORD_WEAK');
  return value;
}

// ---------- сессия сотрудника: отдельная cookie, 12 ч, выход после 30 мин без действий ----------
const cookieName = request => new URL(request.url).protocol === 'https:' ? '__Host-sz-admin' : 'sz-admin';
function adminCookieValue(request) {
  const name = cookieName(request);
  return (request.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='))?.slice(name.length + 1) || '';
}
const adminCookie = (request, value, age) =>
  `${cookieName(request)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;

async function staffSession(request, env, now) {
  const raw = adminCookieValue(request);
  if (!/^[a-f0-9]{64}$/.test(raw)) fail('AUTH_REQUIRED', 401);
  const tokenHash = await hash(raw);
  const row = await env.DB.prepare(`SELECT staff.*, staff_sessions.csrf, staff_sessions.token_hash, staff_sessions.last_seen FROM staff_sessions
    JOIN staff ON staff.id=staff_sessions.staff_id WHERE token_hash=? AND expires_at>? AND last_seen>? AND staff.active=1`).bind(tokenHash, now, now - IDLE).first();
  if (!row) fail('AUTH_REQUIRED', 401);
  if (now - row.last_seen > 60) await env.DB.prepare('UPDATE staff_sessions SET last_seen=? WHERE token_hash=?').bind(now, tokenHash).run();
  return row;
}
const publicStaff = s => ({ id: s.id, name: s.name, phone: s.phone, role: s.role, active: !!s.active, hasPassword: !!s.password_hash, createdAt: s.created_at });
function allow(staff, ...roles) { if (!roles.includes(staff.role)) fail('FORBIDDEN', 403); }

export async function audit(env, staffId, action, target = '', detail = {}, now) {
  await env.DB.prepare('INSERT INTO audit_log(id,staff_id,action,target,detail,created_at) VALUES (?,?,?,?,?,?)')
    .bind(crypto.randomUUID(), staffId, action, target, JSON.stringify(detail), now).run();
}
const auditStmt = (env, staffId, action, target, detail, now) => env.DB.prepare('INSERT INTO audit_log(id,staff_id,action,target,detail,created_at) VALUES (?,?,?,?,?,?)')
  .bind(crypto.randomUUID(), staffId, action, target, JSON.stringify(detail), now);
const historyStmt = (env, orderId, kind, detail, staffId, now) => env.DB.prepare('INSERT INTO order_history(id,order_id,kind,detail,staff_id,created_at) VALUES (?,?,?,?,?,?)')
  .bind(crypto.randomUUID(), orderId, kind, JSON.stringify(detail), staffId, now);

// ---------- вход: номер + пароль → сессия; первый вход (и после сброса) — код по SMS и свой пароль ----------
async function login(request, env, body, now, send) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  await rate(env.DB, 'admin-ip:' + await hmac(env.AUTH_SECRET, ip), 20, 900, now);
  const phone = normalizePhone(body.phone);
  const pkey = await hmac(env.AUTH_SECRET, 'admin:' + phone);
  await rate(env.DB, 'admin-phone:' + pkey, 10, 900, now);
  // 5 неверных паролей подряд — вход по этому номеру закрыт на 15 минут
  const lock = await env.DB.prepare('SELECT count,expires_at FROM rate_limits WHERE key=? AND expires_at>?').bind('admin-fail:' + pkey, now).first();
  if (lock && lock.count >= 5) fail('LOGIN_LOCKED', 429, lock.expires_at - now);
  const staff = await env.DB.prepare('SELECT * FROM staff WHERE phone=? AND active=1').bind(phone).first();
  const passwordOk = staff?.password_hash ? typeof body.password === 'string' && await checkPassword(body.password, staff.password_hash) : !!staff;
  if (!passwordOk) {
    await rate(env.DB, 'admin-fail:' + pkey, 1000, 900, now);
    fail('LOGIN_INVALID', 401); // одинаковый ответ для неизвестного номера и неверного пароля
  }
  // пароль уже задан — вход сразу по номеру и паролю; SMS нужна только при первом входе и после сброса пароля
  if (staff.password_hash) return openSession(request, env, staff, now);
  if (!smsConfigured(env)) fail('SMS_UNAVAILABLE', 503);
  await rate(env.DB, 'admin-cooldown:' + pkey, 1, 60, now);
  const id = crypto.randomUUID(), code = otp();
  await env.DB.batch([
    env.DB.prepare('UPDATE staff_challenges SET consumed_at=? WHERE staff_id=? AND consumed_at IS NULL').bind(now, staff.id),
    env.DB.prepare('INSERT INTO staff_challenges(id,staff_id,code_hash,expires_at,created_at) VALUES (?,?,?,?,?)')
      .bind(id, staff.id, await hmac(env.AUTH_SECRET, `admin:${id}:${code}`), now + 300, now),
  ]);
  try { await send(env, phone, otpMessage(code), 'admin-' + id); }
  catch (error) { if (error?.code !== 'SMS_UNCERTAIN') { await env.DB.prepare('DELETE FROM staff_challenges WHERE id=?').bind(id).run(); fail('SMS_UNAVAILABLE', 503, 60); } }
  return { data: { challengeId: id, setPassword: true, expiresIn: 300 } };
}
async function verify(request, env, body, now) {
  if (!/^[\da-f-]{36}$/.test(body.challengeId || '') || !/^\d{6}$/.test(body.code || '')) fail('CODE_INVALID');
  const row = await env.DB.prepare(`UPDATE staff_challenges SET attempts=attempts+1
    WHERE id=? AND consumed_at IS NULL AND expires_at>? AND attempts<5 RETURNING *`).bind(body.challengeId, now).first();
  if (!row) fail('CODE_EXPIRED');
  if (!equal(row.code_hash, await hmac(env.AUTH_SECRET, `admin:${row.id}:${body.code}`))) fail('CODE_INVALID');
  const staff = await env.DB.prepare('SELECT * FROM staff WHERE id=? AND active=1').bind(row.staff_id).first();
  if (!staff) fail('LOGIN_INVALID', 401);
  const newPassword = staff.password_hash ? null : await hashPassword(passwordField(body.newPassword));
  const consumed = await env.DB.prepare('UPDATE staff_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL RETURNING id').bind(now, row.id).first();
  if (!consumed) fail('CODE_EXPIRED');
  return openSession(request, env, staff, now, newPassword);
}
async function openSession(request, env, staff, now, newPassword = null) {
  const raw = token(), csrfToken = token();
  const statements = [env.DB.prepare('INSERT INTO staff_sessions(token_hash,staff_id,csrf,created_at,last_seen,expires_at) VALUES (?,?,?,?,?,?)')
    .bind(await hash(raw), staff.id, csrfToken, now, now, now + SESSION_TTL), auditStmt(env, staff.id, newPassword ? 'password_set' : 'login', 'staff:' + staff.id, {}, now)];
  if (newPassword) statements.unshift(env.DB.prepare('UPDATE staff SET password_hash=?,updated_at=? WHERE id=? AND password_hash IS NULL').bind(newPassword, now, staff.id));
  await env.DB.batch(statements);
  return { data: { staff: publicStaff({ ...staff, password_hash: staff.password_hash || newPassword }), csrf: csrfToken }, cookie: adminCookie(request, raw, SESSION_TTL) };
}

// ---------- заказы ----------
const json = (value, fallback) => { try { return JSON.parse(value); } catch { return fallback; } };
function listItem(row) {
  const customer = json(row.customer, {}), items = json(row.items, []);
  return { id: row.id, number: row.number, createdAt: row.created_at, status: row.status, receive: row.receive, total: row.total / 100,
    customer: { name: customer.name || '', phone: customer.phone || '' }, count: items.reduce((n, i) => n + i.qty, 0),
    preorder: items.some(i => i.type === 'preorder'), stock: items.some(i => i.type === 'stock'),
    payment: { status: 'on_delivery' }, deleted: !!row.deleted_at, problem: !!row.problem };
}
// условие «проблемный заказ»: 1С отказала / ошибка отправки / SMS не ушла, и это ещё не отмечено решённым
const PROBLEM = `(orders.status='review' OR EXISTS(SELECT 1 FROM order_parts p WHERE p.order_id=orders.id AND p.last_error IS NOT NULL
  AND (orders.problem_resolved_at IS NULL OR p.updated_at>orders.problem_resolved_at))
  OR EXISTS(SELECT 1 FROM sms_outbox s WHERE s.order_id=orders.id AND s.state IN ('failed','uncertain')
  AND (orders.problem_resolved_at IS NULL OR s.created_at>orders.problem_resolved_at)))
  AND NOT (orders.status='review' AND orders.problem_resolved_at IS NOT NULL AND orders.problem_resolved_at>=orders.updated_at)`;

async function listOrders(env, url) {
  const q = url.searchParams, where = [], args = [];
  where.push(q.get('deleted') === '1' ? 'orders.deleted_at IS NOT NULL' : 'orders.deleted_at IS NULL');
  const status = q.get('status');
  if (status && /^[a-z]{2,10}$/.test(status)) { where.push('orders.status=?'); args.push(status); }
  if (['pickup', 'courier'].includes(q.get('receive'))) { where.push('orders.receive=?'); args.push(q.get('receive')); }
  const from = Number(q.get('from')), to = Number(q.get('to'));
  if (Number.isSafeInteger(from) && from > 0) { where.push('orders.created_at>=?'); args.push(from); }
  if (Number.isSafeInteger(to) && to > 0) { where.push('orders.created_at<?'); args.push(to); }
  if (q.get('problem') === '1') where.push(PROBLEM);
  const search = (q.get('q') || '').trim().slice(0, 40);
  if (search) {
    const digits = search.replace(/\D/g, '');
    where.push('(orders.number LIKE ? OR orders.customer LIKE ?)');
    args.push('%' + search.toUpperCase() + '%', '%' + (digits.length >= 4 ? digits : search) + '%');
  }
  const page = Math.max(0, Math.min(1000, Number.parseInt(q.get('page') || '0', 10) || 0));
  const { results } = await env.DB.prepare(`SELECT orders.*, (${PROBLEM}) AS problem FROM orders WHERE ${where.join(' AND ')}
    ORDER BY orders.created_at DESC LIMIT 51 OFFSET ?`).bind(...args, page * 50).all();
  return { orders: results.slice(0, 50).map(listItem), more: results.length > 50, page };
}
function partView(part) {
  const payload = json(part.payload, {});
  return { id: part.id, type: payload.order_type, status: part.status, submitted: !!part.submitted, attempts: part.attempts,
    error: part.last_error || null, errorDetail: part.error_detail ? json(part.error_detail, part.error_detail) : null,
    nextAttempt: part.next_attempt, delivery: payload.delivery || {}, payment: payload.payment || {},
    billingStatus: part.billing_status || null, documentNumber: part.document_number || null, billingMessage: part.billing_message || null,
    vip: !!payload.vip_counterparty_id, test: !!payload.is_test };
}
async function orderDetail(env, id) {
  const order = await env.DB.prepare(`SELECT orders.*, (${PROBLEM}) AS problem FROM orders WHERE id=?`).bind(id).first();
  if (!order) fail('ORDER_NOT_FOUND', 404);
  const [{ results: parts }, { results: history }, { results: sms }] = await Promise.all([
    env.DB.prepare('SELECT * FROM order_parts WHERE order_id=? ORDER BY id').bind(id).all(),
    env.DB.prepare(`SELECT order_history.*, staff.name AS staff_name FROM order_history LEFT JOIN staff ON staff.id=order_history.staff_id
      WHERE order_id=? ORDER BY order_history.created_at, order_history.rowid`).bind(id).all(),
    env.DB.prepare('SELECT id,state,attempts,last_error,created_at,sent_at,sequence FROM sms_outbox WHERE order_id=? ORDER BY sequence').bind(id).all(),
  ]);
  const views = parts.map(partView), delivery = views.find(p => p.delivery?.method)?.delivery || { method: order.receive };
  const items = json(order.items, []).map(i => ({ ...i, price: i.price / 100 }));
  // название позиции, которой не хватило: ищем id товаров из ответа 1С среди позиций заказа
  for (const p of views) if (p.errorDetail) {
    const text = JSON.stringify(p.errorDetail);
    p.missing = items.filter(i => text.includes(i.id) || (i.article && text.includes(i.article))).map(i => ({ name: i.name, article: i.article, size: i.size, weight: i.weight }));
  }
  return { order: { ...listItem(order), language: order.language, comment: order.comment, items, customer: json(order.customer, {}),
    delivery, deletedAt: order.deleted_at, deleteReason: order.delete_reason, problemResolvedAt: order.problem_resolved_at },
    parts: views, sms: sms.map(s => ({ id: s.id, state: s.state, attempts: s.attempts, error: s.last_error, createdAt: s.created_at, sentAt: s.sent_at })),
    history: history.map(h => ({ kind: h.kind, detail: json(h.detail, {}), staff: h.staff_name || null, at: h.created_at })) };
}
async function orderAction(env, staff, id, body, now, send) {
  const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
  if (!order) fail('ORDER_NOT_FOUND', 404);
  const action = body.action, reason = textField(body.reason, 500, 'REASON_INVALID');
  const done = (kind, detail = {}, extra = []) => env.DB.batch([...extra, historyStmt(env, id, kind, detail, staff.id, now), auditStmt(env, staff.id, 'order_' + kind, 'order:' + order.number, detail, now)]);
  if (action === 'printed') { allow(staff, 'admin', 'operator'); await done('printed'); return { ok: true }; }
  allow(staff, 'admin');
  if (action === 'note') {
    if (!reason) fail('REASON_REQUIRED');
    await done('note', { text: reason });
  } else if (action === 'cancel') {
    if (!reason) fail('REASON_REQUIRED');
    if (order.status === 'cancelled') return { ok: true };
    await env.DB.batch([
      env.DB.prepare("UPDATE order_parts SET status='cancelled',updated_at=? WHERE order_id=?").bind(now, id),
      historyStmt(env, id, 'cancelled', { reason, from: order.status }, staff.id, now),
      auditStmt(env, staff.id, 'order_cancelled', 'order:' + order.number, { reason }, now),
    ]);
    await refreshOrderStatus(env, id, now); // статус «отменён» + SMS клиенту через общую очередь
  } else if (action === 'delete') {
    if (!reason) fail('REASON_REQUIRED');
    if (order.deleted_at) return { ok: true };
    // мягкое удаление: заказ остаётся в базе, скрывается из списков и статистики, его можно восстановить
    await done('deleted', { reason }, [env.DB.prepare('UPDATE orders SET deleted_at=?,deleted_by=?,delete_reason=? WHERE id=? AND deleted_at IS NULL').bind(now, staff.id, reason, id)]);
  } else if (action === 'restore') {
    if (!order.deleted_at) return { ok: true };
    await done('restored', { reason }, [env.DB.prepare('UPDATE orders SET deleted_at=NULL,deleted_by=NULL,delete_reason=NULL WHERE id=?').bind(id)]);
  } else if (action === 'retry') {
    // повторить отправку в 1С и неотправленные SMS (кроме «uncertain», если не попросили явно — чтобы не было дубля)
    await done('retry', { sms: !!body.includeUncertain }, [
      env.DB.prepare("UPDATE order_parts SET status=CASE WHEN status='review' THEN 'new' ELSE status END,next_attempt=0,lease_until=0,attempts=0,last_error=NULL,error_detail=NULL WHERE order_id=? AND status NOT IN ('done','cancelled')").bind(id),
      env.DB.prepare(`UPDATE sms_outbox SET state='pending',next_attempt=0,attempts=0,last_error=NULL WHERE order_id=? AND state IN (${body.includeUncertain ? "'failed','uncertain'" : "'failed'"})`).bind(id),
    ]);
    await refreshOrderStatus(env, id, now);
  } else if (action === 'resolve') {
    await done('resolved', { text: reason }, [env.DB.prepare('UPDATE orders SET problem_resolved_at=? WHERE id=?').bind(now, id)]);
  } else fail('ACTION_INVALID');
  return { ok: true };
}

// ---------- сотрудники и журнал (только администратор) ----------
async function saveStaff(env, actor, id, body, now) {
  const name = textField(body.name, 80, 'NAME_INVALID'), role = body.role;
  if (!ROLES.includes(role)) fail('ROLE_INVALID');
  if (!id) {
    if (!name) fail('NAME_INVALID');
    const phone = normalizePhone(body.phone), staffId = crypto.randomUUID();
    const row = await env.DB.prepare('INSERT INTO staff(id,phone,name,role,created_at,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(phone) DO NOTHING RETURNING *')
      .bind(staffId, phone, name, role, now, now).first();
    if (!row) fail('STAFF_EXISTS', 409);
    await audit(env, actor.id, 'staff_created', 'staff:' + staffId, { name, role }, now);
    return { staff: publicStaff(row) };
  }
  const current = await env.DB.prepare('SELECT * FROM staff WHERE id=?').bind(id).first();
  if (!current) fail('STAFF_NOT_FOUND', 404);
  const active = body.active === false ? 0 : 1;
  if (current.id === actor.id && (role !== 'admin' || !active)) fail('SELF_LOCKOUT', 409); // нельзя случайно лишить себя доступа
  const statements = [env.DB.prepare('UPDATE staff SET name=?,role=?,active=?,password_hash=CASE WHEN ? THEN NULL ELSE password_hash END,updated_at=? WHERE id=?')
    .bind(name || current.name, role, active, body.resetPassword ? 1 : 0, now, id)];
  if (!active || body.resetPassword || role !== current.role) statements.push(env.DB.prepare('DELETE FROM staff_sessions WHERE staff_id=?').bind(id));
  statements.push(auditStmt(env, actor.id, 'staff_updated', 'staff:' + id, { name: name || current.name, role, active: !!active, resetPassword: !!body.resetPassword }, now));
  await env.DB.batch(statements);
  return { staff: publicStaff(await env.DB.prepare('SELECT * FROM staff WHERE id=?').bind(id).first()) };
}

// ---------- клиенты (только администратор) ----------
async function listClients(env, url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 40), page = Math.max(0, Number.parseInt(url.searchParams.get('page') || '0', 10) || 0);
  const digits = q.replace(/\D/g, ''), args = [];
  let where = '1=1';
  if (q) { where = '(users.phone LIKE ? OR users.first_name LIKE ? OR users.last_name LIKE ?)'; args.push('%' + (digits.length >= 3 ? digits : q) + '%', '%' + q + '%', '%' + q + '%'); }
  const { results } = await env.DB.prepare(`SELECT users.*, COUNT(orders.id) AS order_count,
      COALESCE(SUM(CASE WHEN orders.status<>'cancelled' THEN orders.total ELSE 0 END),0) AS order_sum, MAX(orders.created_at) AS last_order
    FROM users LEFT JOIN orders ON orders.user_id=users.id AND orders.deleted_at IS NULL
    WHERE ${where} GROUP BY users.id ORDER BY users.created_at DESC LIMIT 51 OFFSET ?`).bind(...args, page * 50).all();
  return { clients: results.slice(0, 50).map(clientView), more: results.length > 50, page };
}
const clientView = u => ({ id: u.id, phone: u.phone, name: `${u.first_name} ${u.last_name}`.trim(), email: u.email, birthday: u.birthday, language: u.language,
  vip: !!u.vip_counterparty_id, createdAt: u.created_at, orders: u.order_count ?? undefined, sum: u.order_sum != null ? u.order_sum / 100 : undefined, lastOrder: u.last_order ?? undefined });
async function clientDetail(env, id) {
  const user = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
  if (!user) fail('CLIENT_NOT_FOUND', 404);
  const { results } = await env.DB.prepare('SELECT orders.*, 0 AS problem FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT 200').bind(id).all();
  const orders = results.map(listItem);
  return { client: { ...clientView(user), addresses: json(user.addresses, []), orders: orders.filter(o => !o.deleted).length,
    sum: orders.filter(o => !o.deleted && o.status !== 'cancelled').reduce((n, o) => n + o.total, 0) }, orders };
}

// ---------- состояние систем (только администратор) ----------
async function systemStatus(request, env, now) {
  const count = (sql, ...a) => env.DB.prepare(sql).bind(...a).first().then(r => r.n);
  const tick = await env.DB.prepare("SELECT value FROM kv WHERE key='tick_at'").first();
  const lastSent = await env.DB.prepare("SELECT MAX(updated_at) AS t FROM order_parts WHERE submitted=1").first();
  return {
    now,
    catalog: await catalogInfo(request, env),
    jobs: { lastRun: tick ? Number(tick.value) : null },
    billing: { configured: !!env.ORDER_API_URL, waiting: await count("SELECT COUNT(*) AS n FROM order_parts WHERE submitted=0 AND status NOT IN ('cancelled','review')"),
      errors: await count('SELECT COUNT(*) AS n FROM order_parts WHERE last_error IS NOT NULL'), lastAccepted: lastSent?.t || null },
    sms: { configured: smsConfigured(env), pending: await count("SELECT COUNT(*) AS n FROM sms_outbox WHERE state IN ('pending','sending')"),
      failed: await count("SELECT COUNT(*) AS n FROM sms_outbox WHERE state='failed'"), uncertain: await count("SELECT COUNT(*) AS n FROM sms_outbox WHERE state='uncertain'"),
      sentToday: await count("SELECT COUNT(*) AS n FROM sms_outbox WHERE state='sent' AND sent_at>=?", now - (now + 5 * 3600) % 86400) },
    telegram: { configured: telegramConfigured(env), pending: await count("SELECT COUNT(*) AS n FROM notify_outbox WHERE state='pending'"), failed: await count("SELECT COUNT(*) AS n FROM notify_outbox WHERE state='failed'") },
    payments: { configured: false },
  };
}

// ---------- маршрутизация /api/admin/* ----------
export async function adminRoute(request, env, path, now, send, respond) {
  if (path === '/api/admin/login' && request.method === 'POST') {
    requireOrigin(request);
    const result = await login(request, env, await jsonBody(request), now, send);
    return respond(result.data, 200, result.cookie ? { 'Set-Cookie': result.cookie } : {});
  }
  if (path === '/api/admin/verify' && request.method === 'POST') {
    requireOrigin(request);
    const result = await verify(request, env, await jsonBody(request), now);
    return respond(result.data, 200, { 'Set-Cookie': result.cookie });
  }
  const staff = await staffSession(request, env, now);
  if (request.method !== 'GET') { requireOrigin(request); if (!equal(request.headers.get('x-csrf-token'), staff.csrf)) fail('CSRF_REJECTED', 403); }
  if (path === '/api/admin/me' && request.method === 'GET') return respond({ staff: publicStaff(staff), csrf: staff.csrf });
  if (path === '/api/admin/logout' && request.method === 'POST') {
    await env.DB.batch([env.DB.prepare('DELETE FROM staff_sessions WHERE token_hash=?').bind(staff.token_hash), auditStmt(env, staff.id, 'logout', 'staff:' + staff.id, {}, now)]);
    return respond({ ok: true }, 200, { 'Set-Cookie': adminCookie(request, '', 0) });
  }
  const url = new URL(request.url);
  if (path === '/api/admin/orders' && request.method === 'GET') { allow(staff, 'admin', 'operator'); return respond(await listOrders(env, url)); }
  let m = path.match(/^\/api\/admin\/orders\/([0-9a-f-]{36})$/);
  if (m && request.method === 'GET') { allow(staff, 'admin', 'operator'); return respond(await orderDetail(env, m[1])); }
  m = path.match(/^\/api\/admin\/orders\/([0-9a-f-]{36})\/action$/);
  if (m && request.method === 'POST') return respond(await orderAction(env, staff, m[1], await jsonBody(request), now, send));
  if (path === '/api/admin/summary' && request.method === 'GET') {
    allow(staff, 'admin', 'operator');
    const day = now - (now + 5 * 3600) % 86400; // начало суток по Ташкенту (UTC+5)
    const row = await env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM orders WHERE deleted_at IS NULL AND created_at>=?) AS today,
      (SELECT COUNT(*) FROM orders WHERE deleted_at IS NULL AND status IN ('new','prep','ready','way')) AS active,
      (SELECT COUNT(*) FROM orders WHERE deleted_at IS NULL AND ${PROBLEM}) AS problems`).bind(day).first();
    return respond({ today: row.today, active: row.active, problems: row.problems });
  }
  // баннеры и картинки — администратор и контент-менеджер
  if (path === '/api/admin/banners' && request.method === 'GET') { allow(staff, 'admin', 'content'); return respond(await listBanners(env)); }
  if (path === '/api/admin/banners' && request.method === 'POST') {
    allow(staff, 'admin', 'content');
    const r = await saveBanner(env, null, await jsonBody(request), now);
    await audit(env, staff.id, 'banner_created', 'banner:' + r.banner.id, { slot: r.banner.slot, title: r.banner.content.ru?.title || r.banner.content.uz?.title || '' }, now);
    return respond(r, 201);
  }
  m = path.match(/^\/api\/admin\/banners\/([0-9a-f-]{36})$/);
  if (m && request.method === 'PUT') {
    allow(staff, 'admin', 'content');
    const body = await jsonBody(request);
    if (body.delete === true) {
      const row = await env.DB.prepare('UPDATE banners SET deleted_at=?,updated_at=? WHERE id=? AND deleted_at IS NULL RETURNING id').bind(now, now, m[1]).first();
      if (!row) fail('BANNER_NOT_FOUND', 404);
      await audit(env, staff.id, 'banner_deleted', 'banner:' + m[1], {}, now);
      return respond({ ok: true });
    }
    const r = await saveBanner(env, m[1], body, now);
    await audit(env, staff.id, 'banner_updated', 'banner:' + m[1], { slot: r.banner.slot, active: r.banner.active }, now);
    return respond(r);
  }
  if (path === '/api/admin/uploads' && request.method === 'GET') { allow(staff, 'admin', 'content'); return respond(await listUploads(env)); }
  if (path === '/api/admin/uploads' && request.method === 'POST') {
    allow(staff, 'admin', 'content');
    const r = await uploadImage(env, request, staff, now);
    await audit(env, staff.id, 'image_uploaded', r.upload.path, { size: r.upload.size }, now);
    return respond(r, 201);
  }
  // видимость товаров — администратор и контент-менеджер
  if (path === '/api/admin/products' && request.method === 'GET') { allow(staff, 'admin', 'content'); return respond(await listProducts(request, env, url)); }
  m = path.match(/^\/api\/admin\/products\/([0-9a-zA-Z-]{1,64})$/);
  if (m && request.method === 'PUT') {
    allow(staff, 'admin', 'content');
    const body = await jsonBody(request), r = await saveFlags(request, env, m[1], body, staff.id, now);
    await audit(env, staff.id, 'product_flags', r.product.article, { hidden: r.product.hidden, pinned: r.product.pinned, badge: r.product.badge }, now);
    return respond(r);
  }
  allow(staff, 'admin');
  if (path === '/api/admin/system' && request.method === 'GET') return respond(await systemStatus(request, env, now));
  if (path === '/api/admin/stats' && request.method === 'GET') return respond(await stats(env, url, now));
  if (path === '/api/admin/clients' && request.method === 'GET') return respond(await listClients(env, url));
  m = path.match(/^\/api\/admin\/clients\/([0-9a-f-]{36})$/);
  if (m && request.method === 'GET') return respond(await clientDetail(env, m[1]));
  if (path === '/api/admin/staff' && request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM staff ORDER BY active DESC, created_at').all();
    return respond({ staff: results.map(publicStaff) });
  }
  if (path === '/api/admin/staff' && request.method === 'POST') return respond(await saveStaff(env, staff, null, await jsonBody(request), now), 201);
  m = path.match(/^\/api\/admin\/staff\/([0-9a-f-]{36})$/);
  if (m && request.method === 'PUT') return respond(await saveStaff(env, staff, m[1], await jsonBody(request), now));
  if (path === '/api/admin/audit' && request.method === 'GET') {
    const page = Math.max(0, Number.parseInt(url.searchParams.get('page') || '0', 10) || 0);
    const { results } = await env.DB.prepare(`SELECT audit_log.*, staff.name AS staff_name FROM audit_log LEFT JOIN staff ON staff.id=audit_log.staff_id
      ORDER BY audit_log.created_at DESC, audit_log.rowid DESC LIMIT 101 OFFSET ?`).bind(page * 100).all();
    return respond({ entries: results.slice(0, 100).map(r => ({ action: r.action, target: r.target, detail: json(r.detail, {}), staff: r.staff_name, at: r.created_at })), more: results.length > 100 });
  }
  fail('NOT_FOUND', 404);
}
