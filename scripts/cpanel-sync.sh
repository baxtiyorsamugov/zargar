#!/usr/bin/env bash
# SOFIZAR — каталог из 1С на хостинге: товары, цены, остатки, фото, размерный ряд → public_html/data.
# На сервере лежит в ~/bin/sofizar-sync.sh (обновляется из репозитория вместе с sofizar-deploy.sh).
# Запускается по cron каждую ночь:
#   bash ~/bin/sofizar-sync.sh >> ~/sofizar-sync.log 2>&1
# Доступ к API 1С — те же ORDER_API_* из ~/sofizar-server/.env, что у заказов.
set -euo pipefail
exec 9>"$HOME/.sofizar-sync.lock"; flock -n 9 || exit 0

REPO="$HOME/zargar"
WEB="${SOFIZAR_WEB:-$HOME/public_html}"
ENVF="$HOME/sofizar-server/.env"
get() { awk -v k="$1" 'index($0,k"=")==1{sub(/^[^=]*=/,"");gsub(/\r/,"");gsub(/^["\047]|["\047]$/,"");print;exit}' "$ENVF"; }
# Node из окружения приложения cPanel (Setup Node.js App), иначе системный
NODE="${SOFIZAR_NODE:-$(ls -d "$HOME"/nodevenv/zargar/server/node/*/bin/node 2>/dev/null | sort -V | tail -1)}"
[ -x "$NODE" ] || NODE="$(command -v node)"

export BILLING_URL="$(get ORDER_API_URL)" BILLING_USER="$(get ORDER_API_USER)" BILLING_PASSWORD="$(get ORDER_API_PASSWORD)" BILLING_TOKEN="$(get ORDER_API_TOKEN)"
export OUT_DIR="$WEB/data"
# товары «только для VIP» — вне public_html, их отдаёт API сайта после входа VIP-клиента
export VIP_DIR="$HOME/sofizar-server/vip"
[ -n "$BILLING_URL" ] || { echo "$(date '+%F %T') ORDER_API_URL не задан в $ENVF"; exit 1; }

echo "$(date '+%F %T') sync start"
# фото из репозитория (выгрузка 02.12.2026) уже на месте — заново качаем только новые и изменённые
"$NODE" "$REPO/api-sync/sync.mjs" --seed-state 2026-12-02T16:00:00+05:00
# фото из 1С приходят в исходном размере (до 1–2 МБ) — уменьшаем до 800 px, JPEG q80, как в репозитории.
# Нужен sharp: на CloudLinux npm ставит его в окружение Node сайта (~/nodevenv/.../lib/node_modules),
# поэтому проверяем, что Node его находит, а не папку.
if "$NODE" -e 'require("sharp")' 2>/dev/null; then
  SHARP_DIR="$HOME/sofizar-tools" IMG_DIR="$WEB/data/img" "$NODE" "$REPO/api-sync/resize-images.mjs" || echo "$(date '+%F %T') resize: были ошибки"
  if [ -d "$VIP_DIR/img" ]; then SHARP_DIR="$HOME/sofizar-tools" IMG_DIR="$VIP_DIR/img" "$NODE" "$REPO/api-sync/resize-images.mjs" || echo "$(date '+%F %T') resize VIP: были ошибки"; fi
else
  echo "$(date '+%F %T') resize пропущен: Node не находит sharp (npm i sharp в окружении сайта)"
fi
# дальше деплой не перезаписывает data/ версией из репозитория
touch "$WEB/data/.host-sync"
# версия в ссылке = хеш файла, чтобы браузеры и кеш хостинга сразу взяли новый каталог
H="$(md5sum "$WEB/data/catalog.js" | cut -c1-10)"
sed -i "s#data/catalog\.js?v=[^\"]*#data/catalog.js?v=$H#g" "$WEB"/*.html
echo "$(date '+%F %T') sync done, catalog.js v=$H"
