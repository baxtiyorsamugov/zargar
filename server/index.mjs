import { ApiError, fail, jsonBody, requireOrigin, hash, equal, cookieValue, sessionCookie } from './security.mjs';
import { session, csrf, publicUser, requestCode, verifyCode, updateProfile, vipLogin, loginMethod, passwordLogin, setPassword } from './auth.mjs';
import { sendSms, smsConfigured } from './sms.mjs';
import { placeOrder, publicOrder, setPartStatus, paymentsEnabled } from './orders.mjs';
import { tick, drainSms, billing } from './jobs.mjs';
import { adminRoute } from './admin.mjs';
import { recordHit } from './stats.mjs';
import { publicBanners } from './banners.mjs';
import { vipScript, vipImage } from './vip.mjs';
import { checkAuthenticity } from './authenticity.mjs';
import { overridesScript } from './products.mjs';
function response(data, status = 200, extra = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff', Vary: 'Cookie', ...extra } });
}
function integrationAuth(request, secret) {
  if (!secret || secret.length < 32) fail('INTEGRATION_UNAVAILABLE', 503);
  if (!equal(request.headers.get('authorization'), 'Bearer ' + secret)) fail('FORBIDDEN', 403);
}
export function createHandler({ send = sendSms, clock = () => Math.floor(Date.now() / 1000), callBilling = billing } = {}) {
  return async function fetchHandler(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname.replace(/\/$/, ''), now = clock();
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (path === '/api/config' && request.method === 'GET') return response({ smsEnabled: !!env.DB && env.AUTH_SECRET?.length >= 32 && smsConfigured(env), turnstileSiteKey: env.TURNSTILE_SITE_KEY || '', vipEnabled: !!env.ORDER_API_URL, paymentsEnabled: paymentsEnabled(env) });
      if (!env.DB || !env.AUTH_SECRET || env.AUTH_SECRET.length < 32) fail('SERVICE_UNAVAILABLE', 503);
      if (path === '/api/internal/tick' && request.method === 'POST') {
        integrationAuth(request, env.JOB_SECRET);
        return response(await tick(env, now, send, callBilling));
      }
      if (path === '/api/integrations/order-status' && request.method === 'POST') {
        integrationAuth(request, env.INTEGRATION_SECRET);
        const body = await jsonBody(request);
        if (typeof body.eventId !== 'string' || !/^[a-zA-Z0-9_.:-]{1,100}$/.test(body.eventId)) fail('EVENT_INVALID');
        const duplicate = await env.DB.prepare('SELECT id FROM integration_events WHERE id=?').bind(body.eventId).first();
        if (duplicate) return response({ duplicate: true });
        const part = await env.DB.prepare('SELECT * FROM order_parts WHERE id=?').bind(body.orderId || '').first();
        if (!part) fail('ORDER_NOT_FOUND', 404);
        const changed = await setPartStatus(env, part, body.status, body.version, now);
        await env.DB.prepare('INSERT OR IGNORE INTO integration_events(id,created_at) VALUES (?,?)').bind(body.eventId, now).run();
        ctx.waitUntil(drainSms(env, now, send, 1));
        return response({ ok: true, changed });
      }
      if (!['GET', 'POST', 'PUT'].includes(request.method)) fail('METHOD_NOT_ALLOWED', 405);
      if (path.startsWith('/api/admin/')) return await adminRoute(request, env, path, now, send, response);
      if ((path === '/api/catalog/overrides' || path === '/api/catalog/overrides.js') && request.method === 'GET') return new Response(await overridesScript(env), { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff' } });
      // nginx хостинга (Engintron) хранит всё, что кончается на .js/.jpg, до 30 дней и не смотрит на Cache-Control и Cookie:
      // адреса, где ответ зависит от посетителя или часто меняется, должны быть без расширения.
      if (path === '/api/vip/catalog.js' && request.method === 'GET') return new Response('', { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store, private' } }); // старый адрес: всегда пусто
      if (path === '/api/vip/items' && request.method === 'GET') return new Response(await vipScript(request, env, now), { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store, private', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff' } });
      if (path.startsWith('/api/vip/image/') && request.method === 'GET') return await vipImage(request, env, path.slice(15), now);
      if (path === '/api/banners' && request.method === 'GET') return response(await publicBanners(env, now), 200, { 'Cache-Control': 'public, max-age=60', Vary: 'Accept-Encoding' });
      if (path === '/api/stats/hit' && request.method === 'POST') { requireOrigin(request); return response(await recordHit(request, env, await jsonBody(request, 2000), now)); }
      if (request.method !== 'GET') requireOrigin(request);
      if (path === '/api/auth/request' && request.method === 'POST') return response(await requestCode(request, env, await jsonBody(request), now, send));
      if (path === '/api/auth/check' && request.method === 'POST') return response(await loginMethod(request, env, await jsonBody(request), now));
      if (path === '/api/auth/login' && request.method === 'POST') {
        const result = await passwordLogin(request, env, await jsonBody(request), now);
        return response(result.data, 200, { 'Set-Cookie': result.cookie });
      }
      if (path === '/api/auth/vip' && request.method === 'POST') {
        const result = await vipLogin(request, env, await jsonBody(request), now, callBilling);
        return response(result.data, 200, { 'Set-Cookie': result.cookie });
      }
      if (path === '/api/auth/verify' && request.method === 'POST') {
        const result = await verifyCode(request, env, await jsonBody(request), now);
        return response(result.data, 200, { 'Set-Cookie': result.cookie });
      }
      if (path === '/api/authenticity' && request.method === 'POST') return response(await checkAuthenticity(request, env, await jsonBody(request, 2000), now, callBilling));
      const user = await session(request, env, now, path !== '/api/session');
      if (path === '/api/session' && request.method === 'GET') return response({ user: user && publicUser(user), csrf: user?.csrf || null });
      if (request.method !== 'GET') csrf(request, user);
      if (path === '/api/auth/logout' && request.method === 'POST') {
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(cookieValue(request))).run();
        return response({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, '', 0) });
      }
      if (path === '/api/auth/password' && request.method === 'POST') return response(await setPassword(request, env, user, await jsonBody(request), now));
      if (path === '/api/profile' && request.method === 'PUT') return response({ user: await updateProfile(env, user, await jsonBody(request), now) });
      if (path === '/api/orders' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(user.id).all();
        return response({ orders: results.map(publicOrder) });
      }
      if (path === '/api/orders' && request.method === 'POST') {
        const result = await placeOrder(request, env, user, await jsonBody(request), now);
        ctx.waitUntil(drainSms(env, now, send, 1));
        return response(result, result.duplicate ? 200 : 201);
      }
      fail('NOT_FOUND', 404);
    } catch (error) {
      if (!(error instanceof ApiError)) console.error('SOFIZAR_API_INTERNAL', crypto.randomUUID());
      const status = error instanceof ApiError ? error.status : 500;
      return response({ error: { code: error instanceof ApiError ? error.code : 'INTERNAL_ERROR', ...(error.retryAfter ? { retryAfter: error.retryAfter } : {}) } }, status,
        error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {});
    }
  };
}
export default { fetch: createHandler() };
