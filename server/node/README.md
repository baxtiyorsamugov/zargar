# API SOFIZAR на хостинге (cPanel / Ahost)

Тот же код API (`server/*.mjs`), что и на Cloudflare, но на обычном Node.js:

- `runtime.mjs` — заменяет привязки Cloudflare: `env.DB` (D1 → SQLite-файл), `env.ASSETS` (файлы сайта), секреты из `.env`.
- `app.mjs` / `app.cjs` — HTTP-сервер для Passenger (cPanel → Setup Node.js App, URL `/api`).
- `tick.mjs` — фоновые задачи (1С, статусы, очередь SMS) по cron раз в 2 минуты, вместо Cloudflare Cron Trigger.

SQLite: на Node 22.5+ встроенный `node:sqlite`, на Node 20 — `better-sqlite3` (ставится через «Run NPM Install»).
Миграции из `server/migrations` применяются автоматически при старте.

## Где что лежит на сервере

| Путь | Что |
|---|---|
| `~/zargar` | клон репозитория (только `frontend` и `server`), обновляется скриптом `~/bin/sofizar-deploy.sh` |
| `~/zargar/server/node` | корень Node-приложения в cPanel |
| `~/sofizar-server/.env` | секреты (права 600), в Git не попадает |
| `~/sofizar-server/sofizar.db` | база пользователей и заказов (SQLite), бэкап — вместе с домашней папкой |

## .env

```
SITE_URL=https://sofizar.uz
AUTH_SECRET=...        # 3 разных случайных значения ≥ 32 байт (openssl rand -hex 32)
JOB_SECRET=...
INTEGRATION_SECRET=...
ESKIZ_EMAIL=...        # Eskiz → СМС шлюз: Email (Логин)
ESKIZ_PASSWORD=...     # Eskiz → СМС шлюз: Секретный ключ
ESKIZ_FROM=4546
ORDER_API_URL=...      # API 1С v2 (только HTTPS), ORDER_API_USER / ORDER_API_PASSWORD / ORDER_API_TOKEN
```

После правки `.env` — перезапуск: `touch ~/zargar/server/node/tmp/restart.txt` (или кнопка Restart в Setup Node.js App).

Проверка: `SOFIZAR_TEST_SQLITE=1 node --test tests/server.test.mjs` — все серверные тесты на этом адаптере.
