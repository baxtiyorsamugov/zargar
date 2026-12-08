#!/usr/bin/env bash
# SOFIZAR — автообновление сайта на хостинге (cPanel, Ahost).
# На сервере лежит в ~/bin/sofizar-deploy.sh (рядом ~/bin/sofizar.htaccess = scripts/cpanel.htaccess).
# Запускается по cron каждые 5 минут:
#   bash ~/bin/sofizar-deploy.sh >> ~/sofizar-deploy.log 2>&1
# Берёт последнюю версию из ветки main и, если она изменилась, копирует frontend/ в public_html.
set -euo pipefail
# не запускаться дважды одновременно
exec 9>"$HOME/.sofizar-deploy.lock"; flock -n 9 || exit 0

REPO="$HOME/zargar"
WEB="${SOFIZAR_WEB:-$HOME/public_html}"
STAMP="$HOME/.sofizar-deployed"

if [ ! -d "$REPO/.git" ]; then
  git clone -q --depth 1 --filter=blob:none --sparse https://github.com/baxtiyorsamugov/zargar.git "$REPO"
  git -C "$REPO" sparse-checkout set frontend server scripts api-sync
fi
cd "$REPO"
# сайт + серверная часть (API) + скрипты деплоя + выгрузка каталога из 1С — остальное на хостинге не нужно
git sparse-checkout set frontend server scripts api-sync
git fetch -q --depth 1 origin main
git reset -q --hard origin/main
REV="$(git rev-parse HEAD)"
# скрипт обновляет сам себя и шаблон .htaccess из репозитория (сработает со следующего запуска)
for pair in "cpanel-deploy.sh:sofizar-deploy.sh" "cpanel.htaccess:sofizar.htaccess" "cpanel-sync.sh:sofizar-sync.sh"; do
  src="$REPO/scripts/${pair%%:*}" dst="$HOME/bin/${pair##*:}"
  if [ -f "$src" ] && ! cmp -s "$src" "$dst"; then cp "$src" "$dst.new" && chmod +x "$dst.new" && mv "$dst.new" "$dst"; fi
done
OLD="$(cat "$STAMP" 2>/dev/null || true)"

# ничего не изменилось — выходим тихо
if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$REV" ] && [ -f "$WEB/index.html" ]; then
  exit 0
fi

mkdir -p "$WEB"
# --delete убирает старые файлы сайта; служебные папки хостинга не трогаем.
# Файлы Cloudflare (_worker.js, _routes.json, _headers) на хостинге не нужны.
KEEP='^(\.well-known|cgi-bin|api|uploads|\.htaccess\.local)$'
# каталог обновляется на хостинге из 1С (sofizar-sync.sh) — тогда data/ из репозитория не копируем
HOSTDATA=0; [ -f "$WEB/data/.host-sync" ] && HOSTDATA=1 && KEEP='^(\.well-known|cgi-bin|api|uploads|data|\.htaccess\.local)$'
SKIP='^(_worker\.js|_routes\.json|_headers|_redirects)$'
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete $([ "$HOSTDATA" = 1 ] && echo "--exclude data/") \
    --exclude '.well-known/' --exclude 'cgi-bin/' --exclude 'api/' --exclude 'uploads/' --exclude '.htaccess.local' \
    --exclude '_worker.js' --exclude '_routes.json' --exclude '_headers' --exclude '_redirects' \
    "$REPO/frontend/" "$WEB/"
else
  # без rsync: собираем новую версию рядом, копируем поверх (сайт не пропадает),
  # затем убираем то, чего в новой версии нет
  NEW="$HOME/.sofizar-new"; rm -rf "$NEW"; cp -a "$REPO/frontend" "$NEW"
  [ "$HOSTDATA" = 1 ] && rm -rf "$NEW/data"
  for f in "$NEW"/* "$NEW"/.[!.]*; do [ -e "$f" ] && [[ "$(basename "$f")" =~ $SKIP ]] && rm -rf "$f"; done
  cp -a "$NEW"/. "$WEB"/
  for f in "$WEB"/* "$WEB"/.[!.]*; do
    b="$(basename "$f")"; [ -e "$f" ] || continue
    [[ "$b" =~ $KEEP || "$b" == ".htaccess" ]] && continue
    [ -e "$NEW/$b" ] || rm -rf "$f"
  done
  rm -rf "$NEW"
fi

# каталог из 1С: версия в ссылке = хеш файла, чтобы браузеры и кеш хостинга сразу брали новый
if [ -f "$WEB/data/catalog.js" ]; then
  H="$(md5sum "$WEB/data/catalog.js" | cut -c1-10)"
  sed -i "s#data/catalog\.js?v=[^\"]*#data/catalog.js?v=$H#g" "$WEB"/*.html
fi
# .htaccess: наш шаблон + блок Passenger, который cPanel (Setup Node.js App) пишет для /api
PASS="$(sed -n '/CLOUDLINUX PASSENGER CONFIGURATION BEGIN/,/CLOUDLINUX PASSENGER CONFIGURATION END/p' "$WEB/.htaccess" 2>/dev/null || true)"
{ [ -n "$PASS" ] && printf '%s\n\n' "$PASS"; cat "$HOME/bin/sofizar.htaccess"; } > "$WEB/.htaccess.new" && mv "$WEB/.htaccess.new" "$WEB/.htaccess"

# серверная часть изменилась — перезапускаем API (Passenger). При --depth 1 старого коммита нет — тогда просто перезапуск.
if [ -z "$OLD" ] || ! git cat-file -e "$OLD" 2>/dev/null || ! git diff --quiet "$OLD" "$REV" -- server 2>/dev/null; then
  mkdir -p "$REPO/server/node/tmp" && touch "$REPO/server/node/tmp/restart.txt"
fi
echo "$REV" > "$STAMP"
echo "$(date '+%F %T') deployed $REV"
