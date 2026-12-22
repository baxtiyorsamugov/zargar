// Товары «только для VIP» (vip_only в /v2/products). Их нет в открытом каталоге data/catalog.*:
// выгрузка (api-sync) кладёт их в закрытую папку вне сайта, а отдаёт их этот код — только вошедшему VIP-клиенту.
// env.VIP есть на хостинге (server/node/runtime.mjs); без него VIP-товаров просто нет.
import { fail } from './security.mjs';
import { session } from './auth.mjs';
import { isStaff } from './admin.mjs';
export async function vipCatalog(env) {
  const data = await env.VIP?.catalog();
  return Array.isArray(data?.products) ? data : { products: [], slim: [] };
}
const isVip = async (request, env, now) => !!(await session(request, env, now, false))?.vip_counterparty_id;
// подключается <script> перед core.js: обычному покупателю приходит пустой ответ
export async function vipScript(request, env, now) {
  if (!await isVip(request, env, now)) return '';
  const { slim } = await vipCatalog(env);
  return 'window.SZ_VIP=' + JSON.stringify({ products: slim }).replace(/</g, '\\u003c') + ';';
}
export async function vipImage(request, env, id, now) {
  if (!await isVip(request, env, now) && !await isStaff(request, env, now)) fail('NOT_FOUND', 404);
  const bytes = await env.VIP?.image(id);
  if (!bytes) fail('NOT_FOUND', 404);
  return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff' } });
}
