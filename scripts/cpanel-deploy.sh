#!/usr/bin/env bash
# SOFIZAR — автообновление сайта на хостинге (cPanel, Ahost).
# Запускается по cron каждые 5 минут:
#   cd ~ && ([ -d zargar ] || git clone -q --depth 1 https://github.com/baxtiyorsamugov/zargar.git) && bash zargar/scripts/cpanel-deploy.sh >> ~/sofizar-deploy.log 2>&1
# Берёт последнюю версию из ветки main и, если она изменилась, копирует frontend/ в public_html.
set -euo pipefail

REPO="$HOME/zargar"
WEB="${SOFIZAR_WEB:-$HOME/public_html}"
STAMP="$HOME/.sofizar-deployed"

cd "$REPO"
git fetch -q --depth 1 origin main
git reset -q --hard origin/main
REV="$(git rev-parse HEAD)"

# ничего не изменилось — выходим тихо
if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$REV" ] && [ -f "$WEB/index.html" ]; then
  exit 0
fi

mkdir -p "$WEB"
# --delete убирает старые файлы сайта; служебные папки хостинга не трогаем.
# Файлы Cloudflare (_worker.js, _routes.json, _headers) на хостинге не нужны.
KEEP='^(\.well-known|cgi-bin|\.htaccess\.local)$'
SKIP='^(_worker\.js|_routes\.json|_headers|_redirects)$'
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete \
    --exclude '.well-known/' --exclude 'cgi-bin/' --exclude '.htaccess.local' \
    --exclude '_worker.js' --exclude '_routes.json' --exclude '_headers' --exclude '_redirects' \
    "$REPO/frontend/" "$WEB/"
else
  # без rsync: собираем новую версию рядом и подменяем содержимое
  NEW="$HOME/.sofizar-new"; rm -rf "$NEW"; cp -a "$REPO/frontend" "$NEW"
  for f in "$NEW"/* "$NEW"/.[!.]*; do [ -e "$f" ] && [[ "$(basename "$f")" =~ $SKIP ]] && rm -rf "$f"; done
  for f in "$WEB"/* "$WEB"/.[!.]*; do [ -e "$f" ] && ! [[ "$(basename "$f")" =~ $KEEP ]] && rm -rf "$f"; done
  cp -a "$NEW"/. "$WEB"/ && rm -rf "$NEW"
fi

cp "$REPO/scripts/cpanel.htaccess" "$WEB/.htaccess"
echo "$REV" > "$STAMP"
echo "$(date '+%F %T') deployed $REV"
