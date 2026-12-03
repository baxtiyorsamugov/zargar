# SOFIZAR

Сайт ювелирной компании SOFIZAR.

## Фронтенд

`frontend/` — витрина (HTML + CSS + JS), `server/` — Cloudflare Pages API с D1:

- `index.html` — главная
- `catalog.html` — каталог: категория, металл, цена, скидки, сортировка, поиск (`#rings`, `#earrings`, `#bracelets`, `#chains`, `#new`, `#sale`)
- `product.html` — карточка товара (`product.html#5`): галерея, металл, размер и таблица размеров, характеристики, похожие
- `about.html` — о заводе: этапы производства, качество
- `info.html` — покупателям: доставка, оплата, контакты, вопросы (`#delivery`, `#payment`, `#stores`, `#faq`)
- `cart.html` — корзина: размеры, количество, промокод (демо `SOFIZAR10`), самовывоз или курьер, оформление заказа
- `account.html` — личный кабинет: обзор, заказы со статусами, избранное, бонусы, адреса, профиль (вкладки по `#orders`, `#favorites`, `#bonus`, `#addresses`, `#profile`)
- `assets/css/main.css` — дизайн-токены (палитра Yuksalish, Manrope) и стили всех страниц
- `assets/js/core.js` — общее: шапка, подвал, переводы UZ/RU/EN, товары, корзина и избранное (localStorage)
- `assets/js/home.js`, `catalog.js`, `product.js`, `cart.js`, `account.js`, `pages.js` — логика страниц
- `assets/fonts/` — Manrope и его лицензия SIL Open Font License 1.1

Товары и остатки поступают из 1С. Вход по SMS, профиль, адреса и история заказов хранятся на сервере; корзина и избранное — в браузере. Демо-покупатели и демо-заказы не используются.

Настройка Eskiz, D1, секретов, очереди SMS и статусов 1С: [server/DEPLOYMENT.md](server/DEPLOYMENT.md). Для новой серверной части нужны Node.js 24 LTS и `npm ci`. После изменений в `server/*.mjs` выполнить `npm run build` — он обновляет публикуемый Pages Worker.

## Запуск локально

1. Windows: дважды щёлкните `start-server.bat`. macOS/Linux: `./start-server.sh`.
2. Откроется http://localhost:8000. Нужен установленный Python 3. Это просмотр вёрстки; серверная авторизация доступна через `npm run db:local`, затем `npm run dev` с локальной D1 и реквизитами в `.dev.vars`.
3. `npm run dev:test` запускает изолированный ручной тест на http://localhost:8788 с локальной D1 и SMS в терминале, без обращений к реальному шлюзу.
