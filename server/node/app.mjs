// SOFIZAR — HTTP-сервер API для хостинга (Passenger / Node.js Selector в cPanel).
// Apache отдаёт сайт как обычные файлы, а запросы /api/* передаёт сюда.
import http from 'node:http';
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { createHandler } from '../index.mjs';
import { createEnv } from './runtime.mjs';

const env = createEnv();
const handle = createHandler();
const MAX_BODY = 64 * 1024, MAX_UPLOAD = 6 * 1024 * 1024; // загрузка картинок из админки — до 5 МБ

function clientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket.remoteAddress || 'local';
}

const server = http.createServer(async (req, res) => {
  try {
    // Passenger может срезать префикс /api (PassengerBaseURI) — возвращаем его
    let path = req.url || '/';
    if (!path.startsWith('/api/') && path !== '/api') path = '/api' + (path.startsWith('/') ? path : '/' + path);
    // адрес сайта: SITE_URL из .env (на хостинге https://sofizar.uz); без него — из заголовков (локальная проверка)
    const first = v => String(v || '').split(',')[0].trim();
    const host = first(req.headers['x-forwarded-host']) || first(req.headers.host) || 'localhost';
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
    const proto = first(req.headers['x-forwarded-proto']) === 'http' || (local && !process.env.SOFIZAR_FORCE_HTTPS) ? 'http' : 'https';
    const origin = env.SITE_URL && !local ? env.SITE_URL : `${proto}://${/^[a-z0-9.:-]+$/i.test(host) ? host : 'localhost'}`;
    const url = new URL(path, origin);

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v == null || k.startsWith(':') || k.startsWith('!')) continue; // служебные заголовки Passenger
      try { headers.set(k, Array.isArray(v) ? v.join(', ') : String(v)); } catch {}
    }
    headers.set('cf-connecting-ip', clientIp(req)); // так серверный код считает лимиты по IP

    let body;
    if (!['GET', 'HEAD'].includes(req.method)) {
      const chunks = []; let size = 0, limit = path === '/api/admin/uploads' ? MAX_UPLOAD : MAX_BODY;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > limit) { res.writeHead(413, { 'Content-Type': 'application/json' }); res.end('{"error":{"code":"BODY_TOO_LARGE"}}'); return; }
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
    }

    const pending = [];
    const ctx = { waitUntil: p => pending.push(Promise.resolve(p).catch(e => console.error('SOFIZAR_BACKGROUND', e?.code || e?.message))), passThroughOnException() {} };
    const response = await handle(new Request(url, { method: req.method, headers, body }), env, ctx);

    const out = {};
    response.headers.forEach((v, k) => { if (k !== 'set-cookie') out[k] = v; });
    const cookies = response.headers.getSetCookie?.() || [];
    if (cookies.length) out['set-cookie'] = cookies;
    res.writeHead(response.status, out);
    res.end(Buffer.from(await response.arrayBuffer()));
    await Promise.all(pending);
  } catch (error) {
    // в журнал — только текст ошибки и место в коде, без данных запроса
    const line = `${new Date().toISOString()} ${String(error?.stack || error).split('\n').slice(0, 4).join(' | ')}\n`;
    console.error('SOFIZAR_NODE_ADAPTER', line);
    try { appendFileSync(join(process.env.HOME || homedir(), 'sofizar-server', 'api-error.log'), line); } catch {}
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end('{"error":{"code":"INTERNAL_ERROR"}}');
  }
});

server.listen(process.env.PORT || 3000, () => console.log('SOFIZAR API ready, sqlite:', env.DB.kind));
export default server;
