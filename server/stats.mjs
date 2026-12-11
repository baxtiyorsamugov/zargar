// SOFIZAR — посещаемость и статистика для админки (ТЗ 2).
// Счётчик свой, без чужих сервисов и без IP: браузер хранит случайный id посетителя, сервер хранит только его HMAC.
import { fail, hmac, rate } from './security.mjs';

const TZ_OFFSET = 5 * 3600; // Ташкент, UTC+5, без перехода на летнее время
export const dayOf = ts => new Date((ts + TZ_OFFSET) * 1000).toISOString().slice(0, 10);
export const dayStart = day => Date.parse(day + 'T00:00:00Z') / 1000 - TZ_OFFSET;
const SOURCES = new Set(['direct', 'google', 'yandex', 'instagram', 'telegram', 'facebook', 'other']);
const DEVICES = new Set(['mobile', 'tablet', 'desktop']);
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|axios/i;

export async function recordHit(request, env, body, now) {
  if (BOT.test(request.headers.get('user-agent') || '')) return { ok: true };
  if (typeof body.vid !== 'string' || !/^[a-f0-9-]{36}$/.test(body.vid)) fail('VISIT_INVALID');
  const vid = await hmac(env.AUTH_SECRET, 'visit:' + body.vid);
  await rate(env.DB, 'hit:' + vid, 300, 3600, now); // не больше 300 просмотров в час с одного браузера
  const source = SOURCES.has(body.source) ? body.source : 'other', device = DEVICES.has(body.device) ? body.device : 'desktop';
  const region = /^[A-Z]{2}$/.test(body.region || '') ? body.region : '';
  await env.DB.prepare(`INSERT INTO visits(day,vid,views,device,source,region,first_at) VALUES (?,?,1,?,?,?,?)
    ON CONFLICT(day,vid) DO UPDATE SET views=views+1`).bind(dayOf(now), vid, device, source, region, now).run();
  return { ok: true };
}

const json = (v, d) => { try { return JSON.parse(v); } catch { return d; } };
async function summary(env, from, to) {
  const a = dayStart(from), b = dayStart(to) + 86400;
  const visits = await env.DB.prepare('SELECT COUNT(DISTINCT vid) AS visitors, COALESCE(SUM(views),0) AS views FROM visits WHERE day>=? AND day<=?').bind(from, to).first();
  const regs = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at>=? AND created_at<?').bind(a, b).first();
  const { results: orders } = await env.DB.prepare('SELECT user_id,status,receive,total,items,created_at FROM orders WHERE deleted_at IS NULL AND created_at>=? AND created_at<?').bind(a, b).all();
  const valid = orders.filter(o => o.status !== 'cancelled' && o.status !== 'pay'); // неоплаченный — ещё не заказ
  const revenue = valid.reduce((n, o) => n + o.total, 0) / 100;
  return { visitors: visits.visitors, views: visits.views, registrations: regs.n, orders: valid.length, cancelled: orders.length - valid.length,
    customers: new Set(valid.map(o => o.user_id)).size, revenue, avgCheck: valid.length ? Math.round(revenue / valid.length) : 0,
    conversion: visits.visitors ? Math.round(valid.length / visits.visitors * 10000) / 100 : 0, _orders: valid };
}
export async function stats(env, url, now) {
  const today = dayOf(now), ok = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && Number.isFinite(Date.parse(d));
  let from = url.searchParams.get('from'), to = url.searchParams.get('to');
  if (!ok(from)) from = today; if (!ok(to)) to = today;
  if (from > to) [from, to] = [to, from];
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  if (days > 400) fail('PERIOD_TOO_LONG');
  const prevTo = new Date(Date.parse(from) - 864e5).toISOString().slice(0, 10), prevFrom = new Date(Date.parse(from) - days * 864e5).toISOString().slice(0, 10);
  const [cur, prev] = await Promise.all([summary(env, from, to), summary(env, prevFrom, prevTo)]);
  // доставка / самовывоз, наличие / предзаказ, топ товаров, по дням
  const receive = { pickup: 0, courier: 0 }, kind = { stock: 0, preorder: 0 }, top = new Map(), byDay = new Map();
  for (let i = 0; i < days; i++) byDay.set(new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10), { visitors: 0, orders: 0, revenue: 0 });
  for (const o of cur._orders) {
    receive[o.receive] = (receive[o.receive] || 0) + 1;
    const items = json(o.items, []), d = byDay.get(dayOf(o.created_at));
    if (d) { d.orders++; d.revenue += o.total / 100; }
    if (items.some(i => i.type === 'preorder')) kind.preorder++; if (items.some(i => i.type === 'stock')) kind.stock++;
    for (const i of items) {
      const row = top.get(i.id) || { id: i.id, name: i.name, article: i.article, image: i.image, qty: 0, sum: 0, orders: 0 };
      row.qty += i.qty; row.sum += i.price * i.qty / 100; row.orders++; top.set(i.id, row);
    }
  }
  const { results: daily } = await env.DB.prepare('SELECT day, COUNT(*) AS visitors FROM visits WHERE day>=? AND day<=? GROUP BY day').bind(from, to).all();
  for (const r of daily) if (byDay.has(r.day)) byDay.get(r.day).visitors = r.visitors;
  const { results: sources } = await env.DB.prepare('SELECT source, COUNT(*) AS n FROM visits WHERE day>=? AND day<=? GROUP BY source ORDER BY n DESC').bind(from, to).all();
  const { results: devices } = await env.DB.prepare('SELECT device, COUNT(*) AS n FROM visits WHERE day>=? AND day<=? GROUP BY device ORDER BY n DESC').bind(from, to).all();
  const strip = ({ _orders, ...rest }) => rest;
  return { from, to, prevFrom, prevTo, current: strip(cur), previous: strip(prev), receive, kind,
    top: [...top.values()].sort((x, y) => y.qty - x.qty || y.sum - x.sum).slice(0, 100),
    daily: [...byDay.entries()].map(([day, v]) => ({ day, ...v })), sources, devices };
}
