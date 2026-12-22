// SOFIZAR — запуск серверной части (server/*.mjs) на обычном Node.js вместо Cloudflare.
// Даёт коду те же «привязки», что и Cloudflare: env.DB (как D1, поверх SQLite), env.ASSETS (файлы сайта)
// и секреты из файла .env. Сам код API не меняется — он общий для Cloudflare и хостинга.
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { dirname, join, resolve, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const home = process.env.HOME || homedir();

// --- настройки: ~/sofizar-server/.env (KEY=VALUE), путь можно переопределить SOFIZAR_ENV ---
export function loadEnv(file = process.env.SOFIZAR_ENV || join(home, 'sofizar-server', '.env')) {
  const env = {};
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!m) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      env[m[1]] = v;
    }
  }
  for (const [k, v] of Object.entries(process.env)) if (/^(AUTH_SECRET|JOB_SECRET|INTEGRATION_SECRET|ESKIZ_|ORDER_API_|BILLING_|SITE_URL|SMS_|TURNSTILE_|SOFIZAR_)/.test(k)) env[k] = v;
  return env;
}

// --- SQLite: встроенный node:sqlite (Node 22.5+) или better-sqlite3 (Node 20) ---
function openSqlite(file) {
  mkdirSync(dirname(file), { recursive: true });
  try {
    if (process.env.SOFIZAR_SQLITE === 'better-sqlite3') throw new Error('forced');
    const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
    const db = new DatabaseSync(file);
    return { db, kind: 'node:sqlite', exec: sql => db.exec(sql) };
  } catch {
    const Database = createRequire(join(here, 'package.json'))('better-sqlite3');
    const db = new Database(file);
    return { db, kind: 'better-sqlite3', exec: sql => db.exec(sql) };
  }
}

// Подмножество API Cloudflare D1, которое использует server/*.mjs:
// prepare().bind().first()/all()/run(), batch([...]) — атомарно в одной транзакции.
export function openD1(file) {
  const { db, kind, exec } = openSqlite(file);
  exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
  const cache = new Map();
  const stmt = sql => { let s = cache.get(sql); if (!s) { s = db.prepare(sql); cache.set(sql, s); } return s; };
  const returnsRows = sql => /^\s*(select|with|pragma)\b/i.test(sql) || /\breturning\b/i.test(sql);
  const clean = row => (row ? { ...row } : row); // node:sqlite отдаёт объекты без прототипа
  const execute = (sql, params, mode) => {
    const s = stmt(sql);
    if (mode === 'first') return clean(s.get(...params)) ?? null;
    if (mode === 'all' || (mode === 'run' && returnsRows(sql))) {
      const results = s.all(...params).map(clean);
      return { success: true, results, meta: { changes: results.length } };
    }
    const r = s.run(...params);
    return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  };
  class Statement {
    constructor(sql, params = []) { this.sql = sql; this.params = params; }
    bind(...params) { return new Statement(this.sql, params); }
    async first() { return execute(this.sql, this.params, 'first'); }
    async all() { return execute(this.sql, this.params, 'all'); }
    async run() { return execute(this.sql, this.params, 'run'); }
  }
  return {
    kind,
    prepare: sql => new Statement(sql),
    async batch(statements) {
      exec('BEGIN IMMEDIATE');
      try {
        const out = statements.map(s => execute(s.sql, s.params, returnsRows(s.sql) ? 'all' : 'run'));
        exec('COMMIT');
        return out;
      } catch (error) { try { exec('ROLLBACK'); } catch {} throw error; }
    },
    async exec(sql) { exec(sql); return { count: 1 }; },
    migrate(dir) {
      exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)');
      const done = new Set(db.prepare('SELECT name FROM _migrations').all().map(r => r.name));
      for (const name of ['0001.sql', ...listSql(dir)].filter((v, i, a) => a.indexOf(v) === i)) {
        if (done.has(name) || !existsSync(join(dir, name))) continue;
        exec('BEGIN'); exec(readFileSync(join(dir, name), 'utf8'));
        db.prepare('INSERT INTO _migrations(name,applied_at) VALUES (?,?)').run(name, Math.floor(Date.now() / 1000));
        exec('COMMIT');
      }
    },
  };
}
function listSql(dir) {
  try { return createRequire(import.meta.url)('node:fs').readdirSync(dir).filter(n => n.endsWith('.sql')).sort(); } catch { return []; }
}

// --- env.ASSETS: отдаёт файлы сайта (нужен серверу для data/catalog.json) ---
const TYPES = { '.json': 'application/json', '.js': 'text/javascript', '.html': 'text/html; charset=utf-8' };
export function assets(root) {
  const base = resolve(root);
  return {
    async fetch(request) {
      const path = decodeURIComponent(new URL(request.url).pathname);
      const file = normalize(join(base, path));
      if (!file.startsWith(base)) return new Response('Not found', { status: 404 });
      try { return new Response(await readFile(file), { headers: { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' } }); }
      catch { return new Response('Not found', { status: 404 }); }
    },
  };
}

// Всё окружение целиком: секреты + DB + ASSETS
export function createEnv() {
  const env = loadEnv();
  const dataDir = env.SOFIZAR_DATA_DIR || join(home, 'sofizar-server');
  const DB = openD1(env.SOFIZAR_DB || join(dataDir, 'sofizar.db'));
  DB.migrate(join(here, '..', 'migrations'));
  const webRoot = resolve(env.SOFIZAR_WEB_ROOT || join(home, 'public_html'));
  // env.UPLOADS: картинки из админки кладутся прямо в папку сайта (uploads/...), Apache их отдаёт сам
  const UPLOADS = {
    async put(path, bytes) {
      const file = normalize(join(webRoot, path));
      if (!file.startsWith(join(webRoot, 'uploads') + '/')) throw new Error('UPLOAD_PATH');
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, bytes, { mode: 0o644 });
    },
  };
  // env.VIP: товары «только для VIP» из выгрузки 1С — лежат вне папки сайта
  const vipDir = join(dataDir, 'vip');
  return { ...env, DB, ASSETS: assets(webRoot), UPLOADS, VIP: vipFiles(vipDir) };
}
export function vipFiles(dir) {
  let cache;
  return {
    async catalog() {
      const file = join(dir, 'catalog.json'), info = await stat(file).catch(() => null);
      if (!info) return null;
      if (cache?.mtime !== info.mtimeMs) cache = { mtime: info.mtimeMs, data: JSON.parse(await readFile(file, 'utf8')) };
      return cache.data;
    },
    async image(id) { return /^[0-9a-f-]{36}$/i.test(id) ? readFile(join(dir, 'img', id + '.jpg')).catch(() => null) : null; },
  };
}
