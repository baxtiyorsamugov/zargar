// Local-only manual QA entry point. Never bundled into the production worker.
import { createServer } from 'node:http';
import { readFile, appendFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { harness } from '../tests/helpers/server.mjs';
import { createHandler } from '../server/index.mjs';
const h = await harness(), root = resolve('frontend'), log = resolve(tmpdir(), 'sofizar-local-test-sms.log');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.pdf': 'application/pdf' };
async function asset(request) {
  const url = new URL(request.url); let name = decodeURIComponent(url.pathname);
  if (name.includes('_worker.js') || name.includes('..')) return new Response('Not found', { status: 404 });
  if (name === '/') name = '/index.html'; else if (!extname(name)) name += '.html';
  const file = resolve(root, '.' + name);
  if (!file.startsWith(root + sep)) return new Response('Not found', { status: 404 });
  try { return new Response(await readFile(file), { headers: { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' } }); }
  catch { return new Response('Not found', { status: 404 }); }
}
h.env.ASSETS = { fetch: asset };
const handler = createHandler({ send: async (_env, phone, message, id) => {
  const text = `[LOCAL TEST ONLY] ${phone} ${message}\n`; console.log(text.trim()); await appendFile(log, text); return 'local-' + id;
} });
const server = createServer(async (req, res) => {
  try {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const request = new Request('http://localhost:8788' + req.url, { method: req.method, headers: req.headers, ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: Buffer.concat(chunks) }) });
    const result = await handler(request, h.env, { waitUntil: promise => promise.catch(() => {}) });
    res.writeHead(result.status, Object.fromEntries(result.headers)); res.end(Buffer.from(await result.arrayBuffer()));
  } catch { res.writeHead(500); res.end('Local test server error'); }
});
server.listen(8788, '127.0.0.1', () => console.log('LOCAL TEST: http://localhost:8788 — fake SMS only; no provider calls. SMS log: ' + log));
async function stop() { server.close(); await h.close(); process.exit(0); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);
