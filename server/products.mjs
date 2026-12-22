// SOFIZAR — видимость товаров на сайте: скрыть, закрепить выше в каталоге, метка «новинка»/«хит».
// Сами товары, цены и остатки приходят из 1С и здесь не меняются.
import { fail } from './security.mjs';
import { vipCatalog } from './vip.mjs';

let catalogCache;
async function catalogProducts(request, env) {
  if (catalogCache?.until > Date.now()) return catalogCache.list;
  const res = await env.ASSETS.fetch(new Request(new URL('/data/catalog.json', request.url)));
  if (!res.ok) fail('CATALOG_UNAVAILABLE', 503);
  const body = await res.json();
  const list = [...(await vipCatalog(env)).products.map(p => ({ ...p, vip: true })), ...(body.products || [])].map(p => ({ vip: !!p.vip, id: String(p.id), name: p.name, article: p.article, cat: p.cat, image: p.image || '', price: p.price, inStock: !!p.inStock,
    isNew: !!p.isNew, isBestseller: !!p.isBestseller }));
  catalogCache = { list, until: Date.now() + 60000, generatedAt: body.generated_at || null };
  return list;
}
export async function catalogInfo(request, env) {
  await catalogProducts(request, env).catch(() => null);
  return { generatedAt: catalogCache?.generatedAt || null, count: catalogCache?.list.length || 0 };
}
const view = (p, f) => ({ ...p, hidden: !!f?.hidden, pinned: !!f?.pinned, badge: f?.badge || '' });

export async function listProducts(request, env, url) {
  const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 60), only = url.searchParams.get('only');
  const page = Math.max(0, Number.parseInt(url.searchParams.get('page') || '0', 10) || 0);
  const { results } = await env.DB.prepare('SELECT * FROM product_flags').all();
  const flags = new Map(results.map(r => [r.product_id, r]));
  let list = await catalogProducts(request, env);
  if (only === 'flagged') list = list.filter(p => { const f = flags.get(p.id); return f && (f.hidden || f.pinned || f.badge); });
  if (q) list = list.filter(p => String(p.article).toLowerCase().includes(q) || String(p.name).toLowerCase().includes(q));
  return { products: list.slice(page * 50, page * 50 + 50).map(p => view(p, flags.get(p.id))), total: list.length, more: list.length > page * 50 + 50, page };
}
export async function saveFlags(request, env, id, body, staffId, now) {
  const list = await catalogProducts(request, env), product = list.find(p => p.id === id);
  if (!product) fail('PRODUCT_NOT_FOUND', 404);
  if (!['', 'new', 'popular'].includes(body.badge ?? '')) fail('BADGE_INVALID');
  const hidden = body.hidden ? 1 : 0, pinned = body.pinned ? 1 : 0, badge = body.badge || '';
  if (!hidden && !pinned && !badge) await env.DB.prepare('DELETE FROM product_flags WHERE product_id=?').bind(id).run();
  else await env.DB.prepare(`INSERT INTO product_flags(product_id,hidden,pinned,badge,staff_id,updated_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(product_id) DO UPDATE SET hidden=excluded.hidden,pinned=excluded.pinned,badge=excluded.badge,staff_id=excluded.staff_id,updated_at=excluded.updated_at`)
    .bind(id, hidden, pinned, badge, staffId, now).run();
  return { product: view(product, { hidden, pinned, badge }) };
}
// для сайта: подключается <script> перед core.js, чтобы каталог сразу строился с учётом настроек
export async function overridesScript(env) {
  const { results } = await env.DB.prepare('SELECT product_id,hidden,pinned,badge FROM product_flags').all();
  const data = { hidden: results.filter(r => r.hidden).map(r => r.product_id), pinned: results.filter(r => r.pinned).map(r => r.product_id),
    badges: Object.fromEntries(results.filter(r => r.badge).map(r => [r.product_id, r.badge])) };
  return 'window.SZ_OVERRIDES=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';';
}
export async function hiddenAmong(env, ids) {
  if (!ids.length) return [];
  const { results } = await env.DB.prepare(`SELECT product_id FROM product_flags WHERE hidden=1 AND product_id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
  return results.map(r => r.product_id);
}
