/* SOFIZAR — админ-панель (этап 1): вход, заказы, проблемные заказы, печать бланка, сотрудники, журнал.
   Все права проверяет сервер; интерфейс только прячет то, что роли всё равно не разрешено. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------- тексты ----------
  const T = {
    ru: {
      productsNav: "Товары на сайте", system: "Состояние систем",
      productsHint: "Товары, цены и остатки приходят из 1С. Здесь — только как товар показывается на сайте.", productSearch: "Артикул или название", onlyFlagged: "Только с настройками",
      hiddenF: "Скрыт", pinnedF: "Закреплён выше", badgeF: "Метка", noBadge: "Без метки", badges: { new: "Новинка", popular: "Хит" }, hide: "Скрыть с сайта", pin: "Закрепить выше",
      inStockF: "В наличии", total: "Всего",
      sys: { catalog: "Каталог из 1С", catalogAt: "Обновлён", products: "товаров", jobs: "Фоновые задачи", lastRun: "Последний запуск", billing: "Заказы в 1С", waiting: "Ждут отправки", errors: "С ошибкой",
        lastAccepted: "Последний принятый", sms: "SMS (Eskiz)", pending: "В очереди", failed: "Ошибки", uncertain: "Под вопросом", sentToday: "Отправлено сегодня", telegram: "Уведомления в Telegram", payments: "Онлайн-оплата",
        ok: "Работает", off: "Не подключено", warnL: "Есть замечания", stale: "Давно не запускались", never: "ещё не было",
        hintBilling: "Нужны HTTPS-адрес и доступы 1С в файле настроек сервера.", hintTelegram: "Создайте бота в @BotFather и добавьте TELEGRAM_BOT_TOKEN и номер чата в файл настроек сервера.", hintPayments: "Подключится после интеграции с банком НБУ." },
      stats: "Статистика", clients: "Клиенты", banners: "Баннеры и реклама",
      visitors: "Посетители", views: "Просмотры страниц", registrations: "Регистрации", ordersKpi: "Заказы", customersKpi: "Покупатели", revenue: "Сумма заказов", avgCheck: "Средний чек", conversion: "Конверсия", cancelledKpi: "Отменено",
      vsPrev: "к прошлому периоду", pYesterday: "Вчера", pMonth: "Этот месяц", pPrevMonth: "Прошлый месяц", from: "С", to: "По", show: "Показать",
      byDay: "Посетители и заказы по дням", deliverySplit: "Доставка и самовывоз", kindSplit: "Наличие и предзаказ", sources: "Откуда пришли", devices: "Устройства",
      topProducts: "Самые заказываемые товары", ordered: "Заказано, шт.", inOrders: "В заказах", exportCsv: "Выгрузить в Excel",
      src: { direct: "Прямой заход", google: "Google", yandex: "Яндекс", instagram: "Instagram", telegram: "Telegram", facebook: "Facebook", other: "Другие сайты" },
      dev: { mobile: "Телефон", tablet: "Планшет", desktop: "Компьютер" }, statsNote: "Посетители считаются самим сайтом: без IP-адресов, сотрудники и боты не учитываются.",
      registered: "Регистрация", lastOrder: "Последний заказ", ordersCount: "Заказов", clientSearch: "Имя или телефон", addresses: "Адреса", email: "Email", birthday: "День рождения", backClients: "← Назад к клиентам",
      bannerAdd: "Добавить баннер", slot: "Место", slots: { hero: "Главный слайдер", strip: "Полоса акции над шапкой", category: "Баннер вверху каталога", listing: "Баннер между карточками каталога", popup: "Всплывающее окно" },
      category: "Категория", allCatalog: "Весь каталог", cats: { rings: "Кольца", earrings: "Серьги", bracelets: "Браслеты", chains: "Цепочки", pendants: "Подвески" },
      imageDesktop: "Картинка для компьютера", imageMobile: "Картинка для телефона", sizeHint: { hero: "1920×800 и 750×1000", category: "1600×400 и 750×500", listing: "1600×320 и 750×375", popup: "800×800 (квадрат)", strip: "картинка не нужна" },
      title: "Заголовок", text: "Текст", button: "Кнопка", link: "Ссылка (страница сайта или https://…)", langsShow: "Показывать на языках", startsAt: "Показ с", endsAt: "Показ до", sort: "Порядок", visible: "Показывать",
      upload: "Загрузить", uploading: "Загрузка…", remove: "Убрать", deleteBanner: "Удалить баннер", noBanners: "Баннеров пока нет. Пока их нет, на сайте показывается стандартное оформление.",
      bstate: { live: "На сайте", scheduled: "Запланирован", ended: "Завершён", off: "Скрыт" }, preview: "Предпросмотр", always: "без срока",
      errB: { BANNER_IMAGE_REQUIRED: "Загрузите картинку для компьютера", BANNER_TEXT_REQUIRED: "Для полосы нужен текст хотя бы на одном языке", BANNER_LANGS_REQUIRED: "Выберите хотя бы один язык", BANNER_DATES_INVALID: "Дата окончания раньше даты начала", BANNER_LINK_INVALID: "Ссылка: адрес страницы сайта или https://…", UPLOAD_TOO_LARGE: "Файл больше 5 МБ", UPLOAD_TYPE: "Нужен JPG, PNG или WEBP", UPLOADS_UNAVAILABLE: "Загрузка картинок работает только на sofizar.uz" },
      loginTitle: "Вход для сотрудников", phone: "Телефон", password: "Пароль", smsCode: "Код из SMS", newPassword: "Новый пароль",
      firstLoginHint: "Первый вход: оставьте пароль пустым — придёт код по SMS, затем задайте свой пароль. Дальше — только номер и пароль.",
      newPasswordHint: "Минимум 10 символов. Его будете вводить при следующих входах.", next: "Получить код", enter: "Войти",
      orders: "Заказы", problems: "Проблемные заказы", staff: "Сотрудники", audit: "Журнал действий", logout: "Выйти",
      today: "Заказов сегодня", active: "В работе", problemsKpi: "Проблемных", search: "Номер заказа или телефон",
      allStatuses: "Все статусы", allReceive: "Доставка и самовывоз", showDeleted: "Удалённые", period: "Период",
      pAll: "Всё время", pToday: "Сегодня", p7: "7 дней", p30: "30 дней",
      number: "Номер", date: "Дата", customer: "Клиент", sum: "Сумма", receive: "Получение", status: "Статус", payment: "Оплата", items: "Товары",
      empty: "Заказов нет", loadMore: "Показать ещё", back: "← Назад к заказам",
      st: { pay: "Ждёт оплаты", new: "Принят", prep: "Готовится", ready: "Готов к выдаче", way: "В пути", done: "Завершён", cancelled: "Отменён", review: "На проверке" },
      rc: { pickup: "Самовывоз", courier: "Курьер" }, onDelivery: "При получении",
      pay: { unpaid: "Ожидается", paid: "Оплачено", declined: "Отклонено", on_delivery: "При получении" },
      stock: "В наличии", preorder: "Предзаказ (до 10 рабочих дней)", size: "Размер", weight: "Вес", qty: "Кол-во", price: "Цена", article: "Артикул",
      client: "Клиент", address: "Адрес", map: "Точка на карте", comment: "Комментарий", language: "Язык",
      paymentTitle: "Оплата", paySum: "Сумма", payCard: "Карта", payNote: "Заказ уходит в 1С только после подтверждения оплаты банком. Неоплаченный заказ отменяется через 30 минут. Статус оплаты меняет только банк.",
      history: "История заказа", parts: "Передача в 1С", sms: "SMS клиенту",
      h: { created: "Заказ оформлен", status: "Статус", printed: "Бланк распечатан", note: "Заметка", cancelled: "Отменён", deleted: "Удалён", restored: "Восстановлен", retry: "Повторная отправка", resolved: "Проблема решена" },
      print: "Печать бланка", cancel: "Отменить заказ", del: "Удалить", restore: "Восстановить", note: "Заметка", retry: "Повторить отправку", resolve: "Отметить решённым",
      reason: "Причина", reasonFor: { cancel: "Причина отмены (клиент получит SMS «отменён»)", delete: "Причина удаления (заказ останется в истории, его можно восстановить)", restore: "Комментарий", note: "Текст заметки", resolve: "Как решили", retry: "Комментарий" },
      ok: "Сохранено", confirm: "Подтвердить", close: "Отмена", deletedBanner: "Заказ удалён", by: "кто",
      problem: "Проблема", err: { BILLING_409: "1С: товара нет или не хватает", BILLING_REJECTED: "Учётная база 1С отклонила заказ", BILLING_400: "1С: заказ не принят (ошибка данных)", BILLING_422: "1С: заказ не принят", BILLING_RETRY: "1С недоступна, повторяем автоматически",
        SMS_REJECTED: "Eskiz отклонил SMS", SMS_UNCERTAIN: "Неизвестно, ушла ли SMS", SEND_INTERRUPTED: "Отправка SMS прервалась", SMS_UNAVAILABLE: "SMS-шлюз недоступен", review: "1С вернула заказ на проверку менеджеру" },
      missing: "Не хватает", submitted: "в 1С", notSubmitted: "ещё не отправлен", attempts: "попыток",
      smsState: { pending: "В очереди", sending: "Отправляется", sent: "Отправлена", failed: "Ошибка", uncertain: "Не уверены, что ушла" },
      staffAdd: "Добавить сотрудника", name: "Имя", role: "Роль", roles: { admin: "Администратор", operator: "Оператор заказов", content: "Контент-менеджер" },
      activeCol: "Доступ", on: "включён", off: "выключен", noPassword: "пароль не задан", edit: "Изменить", resetPass: "Сбросить пароль", disable: "Выключить доступ", enable: "Включить доступ",
      staffHint: "Первый вход сотрудника — по коду из SMS, он сам задаёт пароль. Дальше входит по номеру и паролю.",
      when: "Когда", who: "Кто", what: "Действие", target: "Объект",
      act: { login: "Вход", logout: "Выход", password_set: "Задал пароль", order_printed: "Печать бланка", order_note: "Заметка", order_cancelled: "Отмена заказа", order_deleted: "Удаление заказа", order_restored: "Восстановление заказа", order_retry: "Повтор отправки", order_resolved: "Проблема решена", staff_created: "Добавлен сотрудник", staff_updated: "Изменён сотрудник", staff_created_cli: "Добавлен сотрудник (сервер)", staff_reset_cli: "Сброс пароля (сервер)", banner_created: "Добавлен баннер", banner_updated: "Изменён баннер", banner_deleted: "Удалён баннер", image_uploaded: "Загружена картинка", product_flags: "Настройка товара на сайте" },
      e: { LOGIN_INVALID: "Неверный номер или пароль", LOGIN_LOCKED: "Слишком много попыток. Попробуйте через 15 минут", CODE_INVALID: "Неверный код", CODE_EXPIRED: "Код истёк, запросите новый", PASSWORD_WEAK: "Пароль — минимум 10 символов",
        SMS_UNAVAILABLE: "SMS временно недоступны", RATE_LIMIT: "Подождите минуту и попробуйте снова", PHONE_INVALID: "Проверьте номер", FORBIDDEN: "Нет прав на это действие", REASON_REQUIRED: "Укажите причину",
        STAFF_EXISTS: "Сотрудник с этим номером уже есть", SELF_LOCKOUT: "Нельзя убрать доступ или роль администратора у самого себя", NETWORK: "Нет связи с сервером", default: "Ошибка. Попробуйте ещё раз" },
    },
    uz: {
      productsNav: "Saytdagi mahsulotlar", system: "Tizimlar holati",
      productsHint: "Mahsulotlar, narxlar va qoldiqlar 1C dan keladi. Bu yerda faqat saytda qanday koʻrinishi.", productSearch: "Artikul yoki nom", onlyFlagged: "Faqat sozlanganlar",
      hiddenF: "Yashirilgan", pinnedF: "Yuqoriga qadalgan", badgeF: "Belgi", noBadge: "Belgisiz", badges: { new: "Yangi", popular: "Xit" }, hide: "Saytdan yashirish", pin: "Yuqoriga qadash",
      inStockF: "Mavjud", total: "Jami",
      sys: { catalog: "1C katalogi", catalogAt: "Yangilangan", products: "mahsulot", jobs: "Fon vazifalari", lastRun: "Oxirgi ishga tushish", billing: "1C ga buyurtmalar", waiting: "Yuborishni kutmoqda", errors: "Xatoli",
        lastAccepted: "Oxirgi qabul qilingan", sms: "SMS (Eskiz)", pending: "Navbatda", failed: "Xatolar", uncertain: "Nomaʼlum", sentToday: "Bugun yuborilgan", telegram: "Telegram bildirishnomalari", payments: "Onlayn toʻlov",
        ok: "Ishlayapti", off: "Ulanmagan", warnL: "Eʼtibor bering", stale: "Uzoq vaqt ishga tushmagan", never: "hali boʻlmagan",
        hintBilling: "Server sozlamalar faylida 1C HTTPS manzili va kirish maʼlumotlari kerak.", hintTelegram: "@BotFather da bot yarating va server sozlamalariga TELEGRAM_BOT_TOKEN va chat raqamini qoʻshing.", hintPayments: "NBU bank bilan integratsiyadan soʻng ulanadi." },
      stats: "Statistika", clients: "Mijozlar", banners: "Bannerlar va reklama",
      visitors: "Tashrif buyuruvchilar", views: "Sahifa koʻrishlar", registrations: "Roʻyxatdan oʻtganlar", ordersKpi: "Buyurtmalar", customersKpi: "Xaridorlar", revenue: "Buyurtmalar summasi", avgCheck: "Oʻrtacha chek", conversion: "Konversiya", cancelledKpi: "Bekor qilingan",
      vsPrev: "oldingi davrga nisbatan", pYesterday: "Kecha", pMonth: "Shu oy", pPrevMonth: "Oʻtgan oy", from: "Dan", to: "Gacha", show: "Koʻrsatish",
      byDay: "Kunlar boʻyicha tashriflar va buyurtmalar", deliverySplit: "Yetkazish va olib ketish", kindSplit: "Mavjud va oldindan buyurtma", sources: "Qayerdan kelishdi", devices: "Qurilmalar",
      topProducts: "Eng koʻp buyurtma qilingan mahsulotlar", ordered: "Buyurtma, dona", inOrders: "Buyurtmalarda", exportCsv: "Excelga yuklash",
      src: { direct: "Toʻgʻridan-toʻgʻri", google: "Google", yandex: "Yandex", instagram: "Instagram", telegram: "Telegram", facebook: "Facebook", other: "Boshqa saytlar" },
      dev: { mobile: "Telefon", tablet: "Planshet", desktop: "Kompyuter" }, statsNote: "Tashriflarni saytning oʻzi hisoblaydi: IP-manzilsiz, xodimlar va botlar hisobga olinmaydi.",
      registered: "Roʻyxatdan oʻtgan", lastOrder: "Oxirgi buyurtma", ordersCount: "Buyurtmalar", clientSearch: "Ism yoki telefon", addresses: "Manzillar", email: "Email", birthday: "Tugʻilgan kun", backClients: "← Mijozlarga qaytish",
      bannerAdd: "Banner qoʻshish", slot: "Joy", slots: { hero: "Asosiy slayder", strip: "Shapka ustidagi aksiya qatori", category: "Katalog tepasidagi banner", listing: "Katalog kartochkalari orasidagi banner", popup: "Qalqib chiquvchi oyna" },
      category: "Kategoriya", allCatalog: "Butun katalog", cats: { rings: "Uzuklar", earrings: "Sirgʻalar", bracelets: "Bilaguzuklar", chains: "Zanjirlar", pendants: "Kulonlar" },
      imageDesktop: "Kompyuter uchun rasm", imageMobile: "Telefon uchun rasm", sizeHint: { hero: "1920×800 va 750×1000", category: "1600×400 va 750×500", listing: "1600×320 va 750×375", popup: "800×800 (kvadrat)", strip: "rasm kerak emas" },
      title: "Sarlavha", text: "Matn", button: "Tugma", link: "Havola (sayt sahifasi yoki https://…)", langsShow: "Qaysi tillarda koʻrsatish", startsAt: "Koʻrsatish boshlanishi", endsAt: "Koʻrsatish tugashi", sort: "Tartib", visible: "Koʻrsatish",
      upload: "Yuklash", uploading: "Yuklanmoqda…", remove: "Olib tashlash", deleteBanner: "Bannerni oʻchirish", noBanners: "Hozircha bannerlar yoʻq. Ular boʻlmaganda saytda standart bezak koʻrinadi.",
      bstate: { live: "Saytda", scheduled: "Rejalashtirilgan", ended: "Tugagan", off: "Yashirin" }, preview: "Oldindan koʻrish", always: "muddatsiz",
      errB: { BANNER_IMAGE_REQUIRED: "Kompyuter uchun rasm yuklang", BANNER_TEXT_REQUIRED: "Qator uchun kamida bitta tilda matn kerak", BANNER_LANGS_REQUIRED: "Kamida bitta tilni tanlang", BANNER_DATES_INVALID: "Tugash sanasi boshlanishidan oldin", BANNER_LINK_INVALID: "Havola: sayt sahifasi yoki https://…", UPLOAD_TOO_LARGE: "Fayl 5 MB dan katta", UPLOAD_TYPE: "JPG, PNG yoki WEBP kerak", UPLOADS_UNAVAILABLE: "Rasm yuklash faqat sofizar.uz da ishlaydi" },
      loginTitle: "Xodimlar uchun kirish", phone: "Telefon", password: "Parol", smsCode: "SMS kodi", newPassword: "Yangi parol",
      firstLoginHint: "Birinchi kirish: parolni boʻsh qoldiring — SMS kod keladi, soʻng oʻz parolingizni qoʻying. Keyin faqat raqam va parol.",
      newPasswordHint: "Kamida 10 ta belgi. Keyingi kirishlarda shuni kiritasiz.", next: "Kod olish", enter: "Kirish",
      orders: "Buyurtmalar", problems: "Muammoli buyurtmalar", staff: "Xodimlar", audit: "Amallar jurnali", logout: "Chiqish",
      today: "Bugungi buyurtmalar", active: "Jarayonda", problemsKpi: "Muammoli", search: "Buyurtma raqami yoki telefon",
      allStatuses: "Barcha holatlar", allReceive: "Yetkazish va olib ketish", showDeleted: "Oʻchirilganlar", period: "Davr",
      pAll: "Barcha vaqt", pToday: "Bugun", p7: "7 kun", p30: "30 kun",
      number: "Raqam", date: "Sana", customer: "Mijoz", sum: "Summa", receive: "Qabul qilish", status: "Holat", payment: "Toʻlov", items: "Mahsulotlar",
      empty: "Buyurtmalar yoʻq", loadMore: "Yana koʻrsatish", back: "← Buyurtmalarga qaytish",
      st: { pay: "Toʻlov kutilmoqda", new: "Qabul qilindi", prep: "Tayyorlanmoqda", ready: "Olib ketishga tayyor", way: "Yoʻlda", done: "Yakunlandi", cancelled: "Bekor qilindi", review: "Tekshiruvda" },
      rc: { pickup: "Bosh ofisdan olib ketish", courier: "Kuryer" }, onDelivery: "Qabul qilganda",
      pay: { unpaid: "Kutilmoqda", paid: "Toʻlandi", declined: "Rad etildi", on_delivery: "Qabul qilganda" },
      stock: "Mavjud", preorder: "Oldindan buyurtma (10 ish kunigacha)", size: "Oʻlcham", weight: "Ogʻirlik", qty: "Soni", price: "Narx", article: "Artikul",
      client: "Mijoz", address: "Manzil", map: "Xaritadagi nuqta", comment: "Izoh", language: "Til",
      paymentTitle: "Toʻlov", paySum: "Summa", payCard: "Karta", payNote: "Buyurtma 1C ga faqat bank toʻlovni tasdiqlagandan soʻng yuboriladi. Toʻlanmagan buyurtma 30 daqiqadan keyin bekor qilinadi. Toʻlov holatini faqat bank oʻzgartiradi.",
      history: "Buyurtma tarixi", parts: "1C ga yuborish", sms: "Mijozga SMS",
      h: { created: "Buyurtma berildi", status: "Holat", printed: "Varaqa chop etildi", note: "Eslatma", cancelled: "Bekor qilindi", deleted: "Oʻchirildi", restored: "Tiklandi", retry: "Qayta yuborish", resolved: "Muammo hal qilindi" },
      print: "Varaqani chop etish", cancel: "Buyurtmani bekor qilish", del: "Oʻchirish", restore: "Tiklash", note: "Eslatma", retry: "Qayta yuborish", resolve: "Hal qilingan deb belgilash",
      reason: "Sabab", reasonFor: { cancel: "Bekor qilish sababi (mijozga SMS boradi)", delete: "Oʻchirish sababi (buyurtma tarixda qoladi, tiklash mumkin)", restore: "Izoh", note: "Eslatma matni", resolve: "Qanday hal qilindi", retry: "Izoh" },
      ok: "Saqlandi", confirm: "Tasdiqlash", close: "Bekor", deletedBanner: "Buyurtma oʻchirilgan", by: "kim",
      problem: "Muammo", err: { BILLING_409: "1C: mahsulot yoʻq yoki yetmaydi", BILLING_REJECTED: "1C hisob bazasi buyurtmani rad etdi", BILLING_400: "1C: buyurtma qabul qilinmadi (maʼlumot xatosi)", BILLING_422: "1C: buyurtma qabul qilinmadi", BILLING_RETRY: "1C ishlamayapti, avtomatik qayta urinamiz",
        SMS_REJECTED: "Eskiz SMSni rad etdi", SMS_UNCERTAIN: "SMS ketgani nomaʼlum", SEND_INTERRUPTED: "SMS yuborish uzildi", SMS_UNAVAILABLE: "SMS shlyuz ishlamayapti", review: "1C buyurtmani menejer tekshiruviga qaytardi" },
      missing: "Yetishmaydi", submitted: "1C da", notSubmitted: "hali yuborilmagan", attempts: "urinish",
      smsState: { pending: "Navbatda", sending: "Yuborilmoqda", sent: "Yuborildi", failed: "Xato", uncertain: "Ketgani nomaʼlum" },
      staffAdd: "Xodim qoʻshish", name: "Ism", role: "Rol", roles: { admin: "Administrator", operator: "Buyurtmalar operatori", content: "Kontent-menejer" },
      activeCol: "Kirish", on: "yoqilgan", off: "oʻchirilgan", noPassword: "parol qoʻyilmagan", edit: "Oʻzgartirish", resetPass: "Parolni tiklash", disable: "Kirishni oʻchirish", enable: "Kirishni yoqish",
      staffHint: "Xodim birinchi marta SMS kod bilan kirib, oʻz parolini qoʻyadi. Keyin raqam va parol bilan kiradi.",
      when: "Qachon", who: "Kim", what: "Amal", target: "Obyekt",
      act: { login: "Kirish", logout: "Chiqish", password_set: "Parol qoʻydi", order_printed: "Varaqa chop etildi", order_note: "Eslatma", order_cancelled: "Buyurtma bekor qilindi", order_deleted: "Buyurtma oʻchirildi", order_restored: "Buyurtma tiklandi", order_retry: "Qayta yuborish", order_resolved: "Muammo hal qilindi", staff_created: "Xodim qoʻshildi", staff_updated: "Xodim oʻzgartirildi", staff_created_cli: "Xodim qoʻshildi (server)", staff_reset_cli: "Parol tiklandi (server)", banner_created: "Banner qoʻshildi", banner_updated: "Banner oʻzgartirildi", banner_deleted: "Banner oʻchirildi", image_uploaded: "Rasm yuklandi", product_flags: "Mahsulot sozlamasi" },
      e: { LOGIN_INVALID: "Raqam yoki parol notoʻgʻri", LOGIN_LOCKED: "Urinishlar juda koʻp. 15 daqiqadan soʻng urinib koʻring", CODE_INVALID: "Kod notoʻgʻri", CODE_EXPIRED: "Kod eskirdi, yangisini oling", PASSWORD_WEAK: "Parol kamida 10 ta belgi",
        SMS_UNAVAILABLE: "SMS vaqtincha ishlamayapti", RATE_LIMIT: "Bir daqiqa kutib, qayta urinib koʻring", PHONE_INVALID: "Raqamni tekshiring", FORBIDDEN: "Bu amal uchun huquq yoʻq", REASON_REQUIRED: "Sababni kiriting",
        STAFF_EXISTS: "Bu raqamli xodim allaqachon bor", SELF_LOCKOUT: "Oʻzingizdan administrator huquqini olib boʻlmaydi", NETWORK: "Server bilan aloqa yoʻq", default: "Xato. Qayta urinib koʻring" },
    },
  };
  let lang = (() => { try { return localStorage.getItem("sz-admin-lang") || "ru"; } catch { return "ru"; } })();
  const t = (k) => k.split(".").reduce((o, p) => o?.[p], T[lang]) ?? k;
  const errText = code => T[lang].e[code] || T[lang].errB?.[code] || T[lang].e.default;

  // ---------- форматирование ----------
  const money = n => new Intl.NumberFormat("ru-RU").format(Math.round(n)) + (lang === "uz" ? " soʻm" : " сум");
  const dt = s => new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(s * 1000));
  const tag = (cls, text) => `<span class="tag ${esc(cls)}">${esc(text)}</span>`;
  const phoneFmt = p => String(p || "").replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, "+998 $1 $2 $3 $4");

  // ---------- API ----------
  let csrf = "", me = null;
  async function api(path, body, method) {
    let res;
    try {
      res = await fetch("/api/admin" + path, { method: method || (body === undefined ? "GET" : "POST"), credentials: "same-origin", cache: "no-store",
        headers: { "X-SZ-Request": "1", ...(csrf ? { "X-CSRF-Token": csrf } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    } catch { throw Object.assign(new Error("NETWORK"), { code: "NETWORK" }); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !path.startsWith("/login") && !path.startsWith("/verify")) { showLogin(); throw Object.assign(new Error("AUTH"), { code: "AUTH_REQUIRED" }); }
    if (!res.ok) throw Object.assign(new Error(data.error?.code || "default"), { code: data.error?.code || "default" });
    if (data.csrf) csrf = data.csrf;
    return data;
  }
  function toast(text) {
    const el = document.createElement("div"); el.className = "toast"; el.textContent = text; document.body.append(el);
    setTimeout(() => el.remove(), 2600);
  }

  // ---------- язык ----------
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-t]").forEach(el => { el.textContent = t(el.dataset.t); });
    $$(".lang-switch button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
    $("#lSubmit").textContent = t("enter");
  }
  $$(".lang-switch button").forEach(b => b.addEventListener("click", () => {
    lang = b.dataset.lang; try { localStorage.setItem("sz-admin-lang", lang); } catch {}
    applyLang(); if (me) route();
  }));

  // ---------- вход ----------
  let stage = "phone", challenge = null;
  function showLogin() {
    me = null; csrf = ""; $("#app").hidden = true; $("#login").hidden = false;
    stage = "phone"; $("#stepPhone").hidden = false; $("#stepCode").hidden = true; $("#lError").textContent = ""; applyLang();
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#lSubmit"); btn.disabled = true; $("#lError").textContent = "";
    try {
      if (stage === "phone") {
        const r = await api("/login", { phone: $("#lPhone").value, password: $("#lPass").value || undefined });
        if (r.staff) { $("#lPass").value = ""; return start(r.staff); } // вход по паролю — сразу
        challenge = r; stage = "code";
        $("#stepPhone").hidden = true; $("#stepCode").hidden = false;
        $("#lNewWrap").hidden = $("#lNewHint").hidden = !r.setPassword; $("#lNew").required = !!r.setPassword;
        $("#lCode").value = ""; $("#lCode").focus();
      } else {
        const r = await api("/verify", { challengeId: challenge.challengeId, code: $("#lCode").value.trim(), newPassword: challenge.setPassword ? $("#lNew").value : undefined });
        $("#lPass").value = $("#lNew").value = ""; start(r.staff);
      }
    } catch (err) {
      $("#lError").textContent = errText(err.code);
      if (err.code === "CODE_EXPIRED") { stage = "phone"; $("#stepPhone").hidden = false; $("#stepCode").hidden = true; }
    } finally { btn.disabled = false; applyLang(); }
  });
  $("#logout").addEventListener("click", async () => { try { await api("/logout", {}); } catch {} showLogin(); });

  function start(staff) {
    me = staff; $("#login").hidden = true; $("#app").hidden = false;
    $("#me").innerHTML = `<b>${esc(staff.name)}</b>${esc(t("roles." + staff.role))}`;
    $$("[data-role]").forEach(a => { a.hidden = !a.dataset.role.split(" ").includes(staff.role); });
    try { localStorage.setItem("sz-staff", "1"); } catch {} // сотрудники не попадают в статистику посещений сайта
    applyLang();
    const home = staff.role === "content" ? "#banners" : "#orders";
    const allowed = $$("#nav a").filter(a => !a.hidden).map(a => "#" + a.dataset.route);
    if (!location.hash || !allowed.some(h => location.hash === h || (h === "#orders" && location.hash.startsWith("#order/")))) location.hash = home; else route();
    refreshSummary();
  }

  // ---------- маршруты ----------
  const main = () => $("#main");
  window.addEventListener("hashchange", () => me && route());
  function route() {
    const h = location.hash.slice(1) || "orders", [name, arg] = h.split("/");
    $$("#nav a").forEach(a => a.classList.toggle("on", a.dataset.route === (name === "order" ? lastList : name === "client" ? "clients" : name)));
    if (name === "order" && arg) return viewOrder(arg);
    if (name === "staff" && me.role === "admin") return viewStaff();
    if (name === "audit" && me.role === "admin") return viewAudit();
    if (name === "stats" && me.role === "admin") return viewStats();
    if (name === "clients" && me.role === "admin") return viewClients();
    if (name === "client" && arg && me.role === "admin") return viewClient(arg);
    if (name === "banners" && ["admin", "content"].includes(me.role)) return viewBanners();
    if (name === "products" && ["admin", "content"].includes(me.role)) return viewProducts();
    if (name === "system" && me.role === "admin") return viewSystem();
    if (me.role === "content") return viewBanners();
    lastList = name === "problems" ? "problems" : "orders";
    return viewOrders(lastList === "problems");
  }
  let lastList = "orders";

  async function refreshSummary() {
    if (me?.role === "content") return;
    try {
      const s = await api("/summary"); summary = s;
      const b = $("#problemCount"); b.hidden = !s.problems; b.textContent = s.problems;
      const k = $("#kpis"); if (k) k.innerHTML = kpis(s);
    } catch {}
  }
  let summary = null;
  const kpis = s => s ? `<div class="kpi"><b>${s.today}</b><span>${esc(t("today"))}</span></div><div class="kpi"><b>${s.active}</b><span>${esc(t("active"))}</span></div><div class="kpi ${s.problems ? "bad" : ""}"><b>${s.problems}</b><span>${esc(t("problemsKpi"))}</span></div>` : "";

  // ---------- список заказов ----------
  const filters = { q: "", status: "", receive: "", period: "", deleted: false };
  async function viewOrders(problemsOnly) {
    main().innerHTML = `
      <div class="head"><div><h1>${esc(t(problemsOnly ? "problems" : "orders"))}</h1></div></div>
      ${problemsOnly ? "" : `<div class="kpis" id="kpis">${kpis(summary)}</div>`}
      <form class="filters" id="filters" role="search">
        <input type="search" name="q" placeholder="${esc(t("search"))}" value="${esc(filters.q)}">
        ${problemsOnly ? "" : `<select name="status"><option value="">${esc(t("allStatuses"))}</option>${Object.entries(T[lang].st).map(([k, v]) => `<option value="${k}" ${filters.status === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`}
        <select name="receive"><option value="">${esc(t("allReceive"))}</option>${Object.entries(T[lang].rc).map(([k, v]) => `<option value="${k}" ${filters.receive === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
        <select name="period">${[["", "pAll"], ["today", "pToday"], ["7", "p7"], ["30", "p30"]].map(([v, k]) => `<option value="${v}" ${filters.period === v ? "selected" : ""}>${esc(t(k))}</option>`).join("")}</select>
        ${problemsOnly || me.role !== "admin" ? "" : `<label style="display:flex;align-items:center;gap:6px;font-weight:600"><input type="checkbox" name="deleted" style="width:auto" ${filters.deleted ? "checked" : ""}>${esc(t("showDeleted"))}</label>`}
      </form>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("number"))}</th><th>${esc(t("date"))}</th><th>${esc(t("customer"))}</th><th class="hide-m">${esc(t("receive"))}</th><th>${esc(t("status"))}</th><th class="hide-m">${esc(t("payment"))}</th><th class="num">${esc(t("sum"))}</th></tr></thead><tbody id="rows"></tbody></table>
      <div class="more" id="more" hidden><button class="btn" type="button">${esc(t("loadMore"))}</button></div></div>`;
    const form = $("#filters");
    let timer;
    form.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => {
      const fd = new FormData(form);
      Object.assign(filters, { q: fd.get("q") || "", status: fd.get("status") || "", receive: fd.get("receive") || "", period: fd.get("period") || "", deleted: !!fd.get("deleted") });
      load(0, true);
    }, 250); });
    form.addEventListener("submit", e => e.preventDefault());
    $("#more button").addEventListener("click", () => load(page + 1, false));
    let page = 0;
    async function load(p, reset) {
      const q = new URLSearchParams({ page: p });
      if (filters.q) q.set("q", filters.q);
      if (filters.status && !problemsOnly) q.set("status", filters.status);
      if (filters.receive) q.set("receive", filters.receive);
      if (filters.deleted && !problemsOnly) q.set("deleted", "1");
      if (problemsOnly) q.set("problem", "1");
      const now = Math.floor(Date.now() / 1000);
      if (filters.period === "today") q.set("from", now - (now + 5 * 3600) % 86400);
      else if (filters.period) q.set("from", now - Number(filters.period) * 86400);
      try {
        const r = await api("/orders?" + q);
        page = p;
        const html = r.orders.map(o => `<tr data-id="${esc(o.id)}" class="${o.deleted ? "deleted" : ""}" tabindex="0">
          <td><b>${esc(o.number)}</b>${o.problem ? " " + tag("problem", "!") : ""}<div class="small muted">${o.count} ${lang === "uz" ? "dona" : "шт."}${o.preorder ? " · " + esc(t("preorder")) : ""}</div></td>
          <td>${esc(dt(o.createdAt))}</td>
          <td>${esc(o.customer.name)}<div class="small muted">${esc(phoneFmt(o.customer.phone))}</div></td>
          <td class="hide-m">${esc(t("rc." + o.receive))}</td>
          <td>${tag(o.status, t("st." + o.status))}</td>
          <td class="hide-m">${tag(o.payment.status, t("pay." + o.payment.status))}</td>
          <td class="num">${esc(money(o.total))}</td></tr>`).join("");
        const tbody = $("#rows"); if (!tbody) return;
        if (reset) tbody.innerHTML = html || `<tr><td colspan="7" class="empty">${esc(t("empty"))}</td></tr>`; else tbody.insertAdjacentHTML("beforeend", html);
        $("#more").hidden = !r.more;
        $$("#rows tr[data-id]").forEach(tr => { tr.onclick = () => { location.hash = "#order/" + tr.dataset.id; }; tr.onkeydown = e => { if (e.key === "Enter") tr.onclick(); }; });
      } catch (err) { if (err.code !== "AUTH_REQUIRED") $("#rows").innerHTML = `<tr><td colspan="7" class="empty">${esc(errText(err.code))}</td></tr>`; }
    }
    load(0, true); refreshSummary();
  }

  // ---------- карточка заказа ----------
  async function viewOrder(id) {
    main().innerHTML = `<div class="empty">…</div>`;
    let d;
    try { d = await api("/orders/" + encodeURIComponent(id)); }
    catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<a class="back" href="#${lastList}">${esc(t("back"))}</a><div class="empty">${esc(errText(err.code))}</div>`; return; }
    const o = d.order, isAdmin = me.role === "admin";
    const errors = [];
    if (o.status === "review") errors.push(t("err.review"));
    d.parts.forEach(p => { if (p.error) errors.push(`${p.id}: ${T[lang].err[p.error] || p.error}${p.missing?.length ? ` — ${t("missing")}: ${p.missing.map(m => `${m.name}${m.size ? ", " + t("size") + " " + m.size : ""}${m.weight ? ", " + m.weight + " г" : ""}`).join("; ")}` : ""}`); });
    d.sms.filter(s => s.state === "failed" || s.state === "uncertain").forEach(s => errors.push(`SMS: ${T[lang].err[s.error] || t("smsState." + s.state)}`));
    const deliv = o.delivery || {}, mapLink = (deliv.comment || "").match(/https:\/\/yandex\.uz\/maps\/\S+/)?.[0];
    const pay = d.parts[0]?.payment || {};
    main().innerHTML = `
      <a class="back" href="#${lastList}">${esc(t("back"))}</a>
      <div class="head"><div><h1>${esc(o.number)}</h1><div class="muted">${esc(dt(o.createdAt))} · ${tag(o.status, t("st." + o.status))}</div></div>
        <div class="actions">
          <button class="btn primary" data-act="print">${esc(t("print"))}</button>
          ${isAdmin ? `<button class="btn" data-act="note">${esc(t("note"))}</button>
            ${o.status !== "cancelled" && !o.deletedAt ? `<button class="btn danger" data-act="cancel">${esc(t("cancel"))}</button>` : ""}
            ${o.deletedAt ? `<button class="btn" data-act="restore">${esc(t("restore"))}</button>` : `<button class="btn danger" data-act="delete">${esc(t("del"))}</button>`}` : ""}
        </div></div>
      ${o.deletedAt ? `<div class="alert"><b>${esc(t("deletedBanner"))}</b> · ${esc(dt(o.deletedAt))} · ${esc(o.deleteReason || "")}</div>` : ""}
      ${errors.length && o.problem ? `<div class="alert"><b>${esc(t("problem"))}</b><ul style="margin:6px 0">${errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul>
        ${isAdmin ? `<div class="actions"><button class="btn" data-act="retry">${esc(t("retry"))}</button><button class="btn" data-act="resolve">${esc(t("resolve"))}</button></div>` : ""}</div>` : ""}
      <div class="grid2">
        <div>
          <div class="table-wrap" style="margin-bottom:14px"><table class="items"><thead><tr><th></th><th>${esc(t("items"))}</th><th>${esc(t("size"))}</th><th>${esc(t("weight"))}</th><th class="num">${esc(t("qty"))}</th><th class="num">${esc(t("price"))}</th></tr></thead><tbody>
            ${o.items.map(i => `<tr style="cursor:default"><td><img src="../${esc(i.image)}" alt="" loading="lazy"></td><td><b>${esc(i.name)}</b><div class="small muted">${esc(t("article"))}: ${esc(i.article)} · ${esc(t(i.type === "preorder" ? "preorder" : "stock"))}</div></td>
              <td>${esc(i.size ?? "—")}</td><td>${i.weight ? esc(i.weight) + " г" : "—"}</td><td class="num">${i.qty}</td><td class="num">${esc(money(i.price * i.qty))}</td></tr>`).join("")}
            <tr style="cursor:default"><td colspan="5" class="num"><b>${esc(t("sum"))}</b></td><td class="num"><b>${esc(money(o.total))}</b></td></tr></tbody></table></div>
          <div class="panel"><h2>${esc(t("history"))}</h2><ol class="timeline">${d.history.map(h => `<li><time>${esc(dt(h.at))}</time><div><b>${esc(t("h." + h.kind))}</b>${h.kind === "status" ? ": " + esc(t("st." + h.detail.from)) + " → " + esc(t("st." + h.detail.to)) : ""}${h.detail.reason || h.detail.text ? " — " + esc(h.detail.reason || h.detail.text) : ""}${h.staff ? `<div class="small muted">${esc(h.staff)}</div>` : ""}</div></li>`).join("")}</ol></div>
        </div>
        <div>
          <div class="panel"><h2>${esc(t("client"))}</h2><dl class="kv">
            <dt>${esc(t("customer"))}</dt><dd>${esc(o.customer.name)}</dd>
            <dt>${esc(t("phone"))}</dt><dd><a href="tel:${esc(o.customer.phone)}">${esc(phoneFmt(o.customer.phone))}</a></dd>
            <dt>${esc(t("receive"))}</dt><dd>${esc(t("rc." + o.receive))}</dd>
            ${deliv.address ? `<dt>${esc(t("address"))}</dt><dd>${esc(deliv.address)}</dd>` : ""}
            ${mapLink ? `<dt>${esc(t("map"))}</dt><dd><a href="${esc(mapLink)}" target="_blank" rel="noopener">Yandex</a></dd>` : ""}
            ${o.comment ? `<dt>${esc(t("comment"))}</dt><dd>${esc(o.comment)}</dd>` : ""}
            <dt>${esc(t("language"))}</dt><dd>${esc(String(o.language || "").toUpperCase())}</dd></dl></div>
          <div class="panel"><h2>${esc(t("paymentTitle"))}</h2><dl class="kv">
            <dt>${esc(t("status"))}</dt><dd>${tag(o.payment.status, t("pay." + o.payment.status))}</dd>
            <dt>${esc(t("paySum"))}</dt><dd>${esc(money(o.total))}</dd>
            <dt>${esc(t("payCard"))}</dt><dd>${pay.card_last4 ? "•••• " + esc(pay.card_last4) : "—"}</dd></dl>
            <p class="hint" style="margin-top:8px">${esc(t("payNote"))}</p></div>
          <div class="panel"><h2>${esc(t("parts"))}</h2>${d.parts.map(p => `<div style="margin-bottom:6px"><b>${esc(p.id)}</b> ${tag(p.status, t("st." + p.status))}<div class="small muted">${esc(p.submitted ? t("submitted") : t("notSubmitted"))}${p.attempts ? ` · ${p.attempts} ${esc(t("attempts"))}` : ""}${p.billingStatus ? ` · 1С: ${esc(p.billingStatus)}` : ""}${p.documentNumber ? ` · № ${esc(p.documentNumber)}` : ""}${p.vip ? " · VIP" : ""}${p.test ? " · TEST" : ""}</div>${p.billingMessage ? `<div class="small">${esc(p.billingMessage)}</div>` : ""}</div>`).join("")}</div>
          <div class="panel"><h2>${esc(t("sms"))}</h2>${d.sms.map(s => `<div style="margin-bottom:6px">${tag(s.state, t("smsState." + s.state))} <span class="small muted">${esc(dt(s.sentAt || s.createdAt))}</span></div>`).join("") || "—"}</div>
        </div>
      </div>`;
    $$("[data-act]", main()).forEach(b => b.addEventListener("click", () => act(b.dataset.act, d)));
  }

  function ask(action) {
    return new Promise(resolve => {
      const dlg = document.createElement("dialog");
      const required = ["cancel", "delete", "note"].includes(action);
      dlg.innerHTML = `<form method="dialog"><h2>${esc(t(action === "delete" ? "del" : action))}</h2>
        <label>${esc(t("reasonFor." + action))}<textarea rows="3" maxlength="500" ${required ? "required" : ""}></textarea></label>
        <div class="row"><button class="btn" value="cancel" formnovalidate>${esc(t("close"))}</button><button class="btn ${["cancel", "delete"].includes(action) ? "danger" : "primary"}" value="ok">${esc(t("confirm"))}</button></div></form>`;
      document.body.append(dlg);
      dlg.addEventListener("close", () => { const v = dlg.returnValue === "ok" ? dlg.querySelector("textarea").value.trim() : null; dlg.remove(); resolve(v); });
      dlg.showModal();
    });
  }
  async function act(action, d) {
    if (action === "print") return printSheet(d);
    const reason = await ask(action);
    if (reason === null) return;
    try { await api(`/orders/${d.order.id}/action`, { action, reason }); toast(t("ok")); refreshSummary(); viewOrder(d.order.id); }
    catch (err) { if (err.code !== "AUTH_REQUIRED") toast(errText(err.code)); }
  }

  // ---------- бланк для печати ----------
  function printSheet(d) {
    const o = d.order, deliv = o.delivery || {};
    $("#printSheet").innerHTML = `
      <div class="ps-head"><div><img class="logo" src="../assets/img/sofizar/wordmark.webp" alt="SOFIZAR"><p class="ps-title">${esc(lang === "uz" ? "Buyurtma varaqasi" : "Бланк заказа")} ${esc(o.number)}</p>
        <div>${esc(dt(o.createdAt))} · ${esc(t("st." + o.status))}</div></div>
        <div style="text-align:right"><b>${esc(o.customer.name)}</b><br>${esc(phoneFmt(o.customer.phone))}<br>${esc(t("rc." + o.receive))}${deliv.address ? "<br>" + esc(deliv.address) : ""}</div></div>
      <table><thead><tr><th>№</th><th>${esc(t("items"))}</th><th>${esc(t("article"))}</th><th>${esc(t("size"))}</th><th>${esc(t("weight"))}</th><th>585</th><th>${esc(t("qty"))}</th><th>${esc(t("price"))}</th></tr></thead><tbody>
        ${o.items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.name)}${i.type === "preorder" ? " (" + esc(t("preorder")) + ")" : ""}</td><td>${esc(i.article)}</td><td>${esc(i.size ?? "—")}</td><td>${i.weight ? esc(i.weight) + " г" : "—"}</td><td>✓</td><td>${i.qty}</td><td>${esc(money(i.price * i.qty))}</td></tr>`).join("")}
      </tbody></table>
      <div class="ps-total">${esc(t("sum"))}: ${esc(money(o.total))} · ${esc(t("payment"))}: ${esc(t("pay." + o.payment.status))}</div>
      ${o.comment ? `<p><b>${esc(t("comment"))}:</b> ${esc(o.comment)}</p>` : ""}
      <div class="ps-sign"><div>${lang === "uz" ? "Topshirdi" : "Выдал"}</div><div>${lang === "uz" ? "Qabul qildi" : "Получил"}</div></div>`;
    api(`/orders/${o.id}/action`, { action: "printed" }).catch(() => {});
    window.print();
  }

  // ---------- сотрудники ----------
  async function viewStaff() {
    main().innerHTML = `<div class="empty">…</div>`;
    let r; try { r = await api("/staff"); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    main().innerHTML = `<div class="head"><div><h1>${esc(t("staff"))}</h1><p class="hint">${esc(t("staffHint"))}</p></div><button class="btn primary" id="addStaff">${esc(t("staffAdd"))}</button></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("name"))}</th><th>${esc(t("phone"))}</th><th>${esc(t("role"))}</th><th>${esc(t("activeCol"))}</th></tr></thead><tbody>
      ${r.staff.map(s => `<tr data-id="${esc(s.id)}" tabindex="0"><td><b>${esc(s.name)}</b>${s.hasPassword ? "" : `<div class="small muted">${esc(t("noPassword"))}</div>`}</td><td>${esc(phoneFmt(s.phone))}</td><td>${esc(t("roles." + s.role))}</td><td>${tag(s.active ? "done" : "cancelled", t(s.active ? "on" : "off"))}</td></tr>`).join("")}
      </tbody></table></div>`;
    $("#addStaff").onclick = () => staffDialog(null);
    $$("tr[data-id]", main()).forEach(tr => { tr.onclick = () => staffDialog(r.staff.find(s => s.id === tr.dataset.id)); });
  }
  function staffDialog(s) {
    const dlg = document.createElement("dialog");
    dlg.innerHTML = `<form method="dialog"><h2>${esc(s ? t("edit") : t("staffAdd"))}</h2>
      <label>${esc(t("name"))}<input name="name" maxlength="80" required value="${esc(s?.name || "")}"></label>
      <label>${esc(t("phone"))}<input name="phone" type="tel" required ${s ? "disabled" : ""} value="${esc(s ? phoneFmt(s.phone) : "")}" placeholder="+998 90 123 45 67"></label>
      <label>${esc(t("role"))}<select name="role">${Object.entries(T[lang].roles).map(([k, v]) => `<option value="${k}" ${(s?.role || "operator") === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
      ${s ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="active" style="width:auto" ${s.active ? "checked" : ""}>${esc(t("activeCol"))}: ${esc(t("on"))}</label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="reset" style="width:auto">${esc(t("resetPass"))}</label>` : ""}
      <p class="error" role="alert"></p>
      <div class="row"><button class="btn" value="cancel" formnovalidate>${esc(t("close"))}</button><button class="btn primary" value="ok">${esc(t("confirm"))}</button></div></form>`;
    document.body.append(dlg);
    const form = dlg.querySelector("form");
    form.addEventListener("submit", async (e) => {
      if (e.submitter?.value !== "ok") return;
      e.preventDefault();
      const fd = new FormData(form);
      try {
        if (s) await api("/staff/" + s.id, { name: fd.get("name"), role: fd.get("role"), active: !!fd.get("active"), resetPassword: !!fd.get("reset") }, "PUT");
        else await api("/staff", { name: fd.get("name"), phone: fd.get("phone"), role: fd.get("role") });
        dlg.close(); toast(t("ok")); viewStaff();
      } catch (err) { form.querySelector(".error").textContent = errText(err.code); }
    });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  // ---------- журнал ----------
  async function viewAudit() {
    main().innerHTML = `<div class="empty">…</div>`;
    let r; try { r = await api("/audit"); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    main().innerHTML = `<div class="head"><h1>${esc(t("audit"))}</h1></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("when"))}</th><th>${esc(t("who"))}</th><th>${esc(t("what"))}</th><th>${esc(t("target"))}</th></tr></thead><tbody>
      ${r.entries.map(e => `<tr style="cursor:default"><td>${esc(dt(e.at))}</td><td>${esc(e.staff || "—")}</td><td>${esc(t("act." + e.action))}${e.detail.reason || e.detail.text ? `<div class="small muted">${esc(e.detail.reason || e.detail.text)}</div>` : ""}</td><td class="small">${esc(e.target.replace(/^order:/, "").replace(/^staff:.*/, e.detail.name || ""))}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">—</td></tr>`}
      </tbody></table></div>`;
  }

  // ---------- товары на сайте ----------
  const productFilter = { q: "", only: false };
  async function viewProducts() {
    main().innerHTML = `<div class="head"><div><h1>${esc(t("productsNav"))}</h1><p class="hint">${esc(t("productsHint"))}</p></div></div>
      <form class="filters" id="pf" role="search"><input type="search" name="q" placeholder="${esc(t("productSearch"))}" value="${esc(productFilter.q)}">
        <label class="inline"><input type="checkbox" name="only" ${productFilter.only ? "checked" : ""}>${esc(t("onlyFlagged"))}</label><span class="muted small" id="ptotal"></span></form>
      <div class="table-wrap"><table class="items"><thead><tr><th></th><th>${esc(t("items"))}</th><th>${esc(t("article"))}</th><th class="num">${esc(t("price"))}</th><th>${esc(t("hiddenF"))}</th><th>${esc(t("pinnedF"))}</th><th>${esc(t("badgeF"))}</th></tr></thead><tbody id="prows"></tbody></table>
      <div class="more" id="pmore" hidden><button class="btn" type="button">${esc(t("loadMore"))}</button></div></div>`;
    let page = 0, timer;
    async function load(p, reset) {
      try {
        const r = await api(`/products?page=${p}${productFilter.q ? "&q=" + encodeURIComponent(productFilter.q) : ""}${productFilter.only ? "&only=flagged" : ""}`); page = p;
        $("#ptotal").textContent = `${t("total")}: ${r.total}`;
        const html = r.products.map(pr => `<tr data-id="${esc(pr.id)}" style="cursor:default" class="${pr.hidden ? "deleted" : ""}"><td>${pr.image ? `<img src="../${esc(pr.image)}" alt="" loading="lazy">` : ""}</td>
          <td><b>${esc(pr.name)}</b>${pr.vip ? " <b>· VIP</b>" : ""}<div class="small muted">${esc(t("cats." + pr.cat))}${pr.inStock ? " · " + esc(t("inStockF")) : " · " + esc(t("preorder"))}</div></td><td>${esc(pr.article)}</td><td class="num">${esc(money(pr.price))}</td>
          <td><input type="checkbox" data-f="hidden" ${pr.hidden ? "checked" : ""} aria-label="${esc(t("hide"))}"></td><td><input type="checkbox" data-f="pinned" ${pr.pinned ? "checked" : ""} aria-label="${esc(t("pin"))}"></td>
          <td><select data-f="badge"><option value="">${esc(t("noBadge"))}</option>${["new", "popular"].map(b => `<option value="${b}" ${pr.badge === b ? "selected" : ""}>${esc(t("badges." + b))}</option>`).join("")}</select></td></tr>`).join("");
        const tb = $("#prows"); if (!tb) return;
        if (reset) tb.innerHTML = html || `<tr><td colspan="7" class="empty">—</td></tr>`; else tb.insertAdjacentHTML("beforeend", html);
        $("#pmore").hidden = !r.more;
        $$("#prows tr[data-id]").forEach(tr => tr.querySelectorAll("[data-f]").forEach(el => { el.onchange = async () => {
          const body = { hidden: tr.querySelector("[data-f=hidden]").checked, pinned: tr.querySelector("[data-f=pinned]").checked, badge: tr.querySelector("[data-f=badge]").value };
          try { await api("/products/" + encodeURIComponent(tr.dataset.id), body, "PUT"); tr.classList.toggle("deleted", body.hidden); toast(t("ok")); } catch (e) { toast(errText(e.code)); }
        }; }));
      } catch (err) { if (err.code !== "AUTH_REQUIRED") $("#prows").innerHTML = `<tr><td colspan="7" class="empty">${esc(errText(err.code))}</td></tr>`; }
    }
    $("#pf").addEventListener("input", e => { clearTimeout(timer); timer = setTimeout(() => { const fd = new FormData($("#pf")); productFilter.q = (fd.get("q") || "").trim(); productFilter.only = !!fd.get("only"); load(0, true); }, 250); });
    $("#pf").addEventListener("submit", e => e.preventDefault());
    $("#pmore button").onclick = () => load(page + 1, false);
    load(0, true);
  }

  // ---------- состояние систем ----------
  async function viewSystem() {
    main().innerHTML = `<div class="empty">…</div>`;
    let d; try { d = await api("/system"); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    const when = ts => ts ? dt(ts) : t("sys.never");
    const card = (title, state, rows, hint) => `<div class="panel"><div class="head" style="margin-bottom:8px"><h2 style="margin:0">${esc(title)}</h2>${tag(state === "ok" ? "done" : state === "warn" ? "pending" : "cancelled", t("sys." + (state === "ok" ? "ok" : state === "warn" ? "warnL" : "off")))}</div>
      <dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${hint ? `<p class="hint" style="margin-top:8px">${esc(hint)}</p>` : ""}</div>`;
    const jobsState = !d.jobs.lastRun ? "off" : d.now - d.jobs.lastRun > 600 ? "warn" : "ok";
    main().innerHTML = `<div class="head"><h1>${esc(t("system"))}</h1></div><div class="grid2" style="grid-template-columns:1fr 1fr">
      ${card(t("sys.catalog"), d.catalog.generatedAt ? (Date.now() - Date.parse(d.catalog.generatedAt) > 3 * 864e5 ? "warn" : "ok") : "off", [[t("sys.catalogAt"), d.catalog.generatedAt ? dt(Date.parse(d.catalog.generatedAt) / 1000) : "—"], [t("total"), d.catalog.count + " " + t("sys.products")]])}
      ${card(t("sys.jobs"), jobsState, [[t("sys.lastRun"), when(d.jobs.lastRun)]])}
      ${card(t("sys.billing"), d.billing.configured ? (d.billing.errors ? "warn" : "ok") : "off", [[t("sys.waiting"), d.billing.waiting], [t("sys.errors"), d.billing.errors], [t("sys.lastAccepted"), when(d.billing.lastAccepted)]], d.billing.configured ? "" : t("sys.hintBilling"))}
      ${card(t("sys.sms"), d.sms.configured ? (d.sms.failed || d.sms.uncertain ? "warn" : "ok") : "off", [[t("sys.sentToday"), d.sms.sentToday], [t("sys.pending"), d.sms.pending], [t("sys.failed"), d.sms.failed], [t("sys.uncertain"), d.sms.uncertain]])}
      ${card(t("sys.telegram"), d.telegram.configured ? (d.telegram.failed ? "warn" : "ok") : "off", [[t("sys.pending"), d.telegram.pending], [t("sys.failed"), d.telegram.failed]], d.telegram.configured ? "" : t("sys.hintTelegram"))}
      ${card(t("sys.payments"), "off", [], t("sys.hintPayments"))}
    </div>`;
  }

  // ---------- статистика (ТЗ 2) ----------
  const tashkentDay = (ts = Date.now() / 1000) => new Date((ts + 5 * 3600) * 1000).toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const statsPeriod = { from: tashkentDay(), to: tashkentDay(), preset: "today" };
  function presetRange(p) {
    const today = tashkentDay(), m = today.slice(0, 8) + "01";
    if (p === "today") return [today, today];
    if (p === "yesterday") return [addDays(today, -1), addDays(today, -1)];
    if (p === "7") return [addDays(today, -6), today];
    if (p === "30") return [addDays(today, -29), today];
    if (p === "month") return [m, today];
    if (p === "prevMonth") { const end = addDays(m, -1); return [end.slice(0, 8) + "01", end]; }
    return [statsPeriod.from, statsPeriod.to];
  }
  const delta = (cur, prev) => {
    if (!prev && !cur) return "";
    if (!prev) return `<span class="delta up">+${cur}</span>`;
    const p = Math.round((cur - prev) / prev * 100);
    return `<span class="delta ${p >= 0 ? "up" : "down"}">${p >= 0 ? "+" : ""}${p}%</span>`;
  };
  const fmtN = n => new Intl.NumberFormat("ru-RU").format(n);
  function bars(rows, total) {
    return `<div class="bars">${rows.map(([label, n]) => `<div class="bar-row"><span>${esc(label)}</span><div class="bar"><i style="width:${total ? Math.round(n / total * 100) : 0}%"></i></div><b>${fmtN(n)}</b><em>${total ? Math.round(n / total * 100) : 0}%</em></div>`).join("")}</div>`;
  }
  function dayChart(daily) {
    const W = 760, H = 220, pad = 28, n = daily.length, maxV = Math.max(1, ...daily.map(d => d.visitors)), maxO = Math.max(1, ...daily.map(d => d.orders));
    const x = i => pad + (n === 1 ? (W - 2 * pad) / 2 : i * (W - 2 * pad) / (n - 1)), bw = Math.max(3, Math.min(24, (W - 2 * pad) / n * 0.6));
    const yV = v => H - pad - v / maxV * (H - 2 * pad), yO = v => H - pad - v / maxO * (H - 2 * pad);
    const line = daily.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${yO(d.orders).toFixed(1)}`).join("");
    const step = Math.ceil(n / 8);
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(t("byDay"))}">
      <line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" class="axis"/>
      ${daily.map((d, i) => `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${yV(d.visitors).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - pad - yV(d.visitors)).toFixed(1)}" rx="2" class="bv"><title>${esc(d.day)}: ${d.visitors} / ${d.orders}</title></rect>`).join("")}
      ${n > 1 ? `<path d="${line}" class="lo"/>` : ""}${daily.map((d, i) => `<circle cx="${x(i).toFixed(1)}" cy="${yO(d.orders).toFixed(1)}" r="3" class="po"/>`).join("")}
      ${daily.map((d, i) => i % step === 0 || i === n - 1 ? `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(d.day.slice(8))}.${esc(d.day.slice(5, 7))}</text>` : "").join("")}
      <text x="${pad}" y="14" class="lv">${esc(t("visitors"))}: ${fmtN(maxV)} max</text><text x="${W - pad}" y="14" text-anchor="end" class="lo-t">${esc(t("ordersKpi"))}: ${fmtN(maxO)} max</text>
    </svg>`;
  }
  async function viewStats() {
    const [from, to] = presetRange(statsPeriod.preset); statsPeriod.from = from; statsPeriod.to = to;
    main().innerHTML = `<div class="head"><div><h1>${esc(t("stats"))}</h1><p class="hint">${esc(t("statsNote"))}</p></div></div>
      <form class="filters" id="period">
        <select name="preset">${[["today", "pToday"], ["yesterday", "pYesterday"], ["7", "p7"], ["30", "p30"], ["month", "pMonth"], ["prevMonth", "pPrevMonth"], ["custom", "period"]].map(([v, k]) => `<option value="${v}" ${statsPeriod.preset === v ? "selected" : ""}>${esc(t(k))}</option>`).join("")}</select>
        <label class="inline">${esc(t("from"))}<input type="date" name="from" value="${from}"></label><label class="inline">${esc(t("to"))}<input type="date" name="to" value="${to}"></label>
      </form><div id="statsBody"><div class="empty">…</div></div>`;
    const form = $("#period");
    form.addEventListener("change", e => {
      const fd = new FormData(form);
      if (e.target.name === "preset") statsPeriod.preset = fd.get("preset"); else { statsPeriod.preset = "custom"; statsPeriod.from = fd.get("from"); statsPeriod.to = fd.get("to"); }
      viewStats();
    });
    let d; try { d = await api(`/stats?from=${from}&to=${to}`); } catch (err) { if (err.code !== "AUTH_REQUIRED") $("#statsBody").innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    const c = d.current, p = d.previous;
    const k = (key, val, prev, fmt = fmtN, cls = "") => `<div class="kpi ${cls}"><b>${fmt(val)}</b><span>${esc(t(key))}</span>${delta(val, prev)}</div>`;
    const totalOrders = d.receive.pickup + d.receive.courier, visitsTotal = d.sources.reduce((n, r) => n + r.n, 0);
    $("#statsBody").innerHTML = `
      <div class="kpis">${k("visitors", c.visitors, p.visitors)}${k("registrations", c.registrations, p.registrations)}${k("customersKpi", c.customers, p.customers)}${k("ordersKpi", c.orders, p.orders)}
        ${k("revenue", c.revenue, p.revenue, money)}${k("avgCheck", c.avgCheck, p.avgCheck, money)}${k("conversion", c.conversion, p.conversion, v => v + "%")}${c.cancelled ? k("cancelledKpi", c.cancelled, p.cancelled, fmtN, "bad") : ""}</div>
      <p class="hint" style="margin:-6px 0 14px">${esc(t("vsPrev"))}: ${esc(d.prevFrom)} — ${esc(d.prevTo)} · ${esc(t("views"))}: ${fmtN(c.views)}</p>
      ${d.daily.length > 1 ? `<div class="panel"><h2>${esc(t("byDay"))}</h2>${dayChart(d.daily)}<div class="legend"><span class="lv-k">${esc(t("visitors"))}</span><span class="lo-k">${esc(t("ordersKpi"))}</span></div></div>` : ""}
      <div class="grid3">
        <div class="panel"><h2>${esc(t("deliverySplit"))}</h2>${bars([[t("rc.courier"), d.receive.courier], [t("rc.pickup"), d.receive.pickup]], totalOrders)}</div>
        <div class="panel"><h2>${esc(t("kindSplit"))}</h2>${bars([[t("stock"), d.kind.stock], [t("preorder"), d.kind.preorder]], totalOrders)}</div>
        <div class="panel"><h2>${esc(t("sources"))}</h2>${bars(d.sources.map(r => [t("src." + r.source), r.n]), visitsTotal)}<h2 style="margin-top:14px">${esc(t("devices"))}</h2>${bars(d.devices.map(r => [t("dev." + r.device), r.n]), visitsTotal)}</div>
      </div>
      <div class="head" style="margin-top:6px"><h2 style="margin:0">${esc(t("topProducts"))}</h2><button class="btn" id="csv" ${d.top.length ? "" : "disabled"}>${esc(t("exportCsv"))}</button></div>
      <div class="table-wrap"><table class="items"><thead><tr><th></th><th>${esc(t("items"))}</th><th>${esc(t("article"))}</th><th class="num">${esc(t("ordered"))}</th><th class="num hide-m">${esc(t("inOrders"))}</th><th class="num">${esc(t("sum"))}</th></tr></thead><tbody>
        ${d.top.map(r => `<tr style="cursor:default"><td><img src="../${esc(r.image)}" alt="" loading="lazy"></td><td>${esc(r.name)}</td><td>${esc(r.article)}</td><td class="num"><b>${fmtN(r.qty)}</b></td><td class="num hide-m">${fmtN(r.orders)}</td><td class="num">${esc(money(r.sum))}</td></tr>`).join("") || `<tr><td colspan="6" class="empty">${esc(t("empty"))}</td></tr>`}
      </tbody></table></div>`;
    $("#csv").onclick = () => {
      const rows = [[t("items"), t("article"), t("ordered"), t("inOrders"), t("sum")], ...d.top.map(r => [r.name, r.article, r.qty, r.orders, Math.round(r.sum)])];
      const csv = "﻿" + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = `sofizar-top-${d.from}_${d.to}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
  }

  // ---------- клиенты ----------
  const clientFilter = { q: "" };
  async function viewClients() {
    main().innerHTML = `<div class="head"><h1>${esc(t("clients"))}</h1></div>
      <form class="filters" id="cf" role="search"><input type="search" name="q" placeholder="${esc(t("clientSearch"))}" value="${esc(clientFilter.q)}"></form>
      <div class="table-wrap"><table><thead><tr><th>${esc(t("customer"))}</th><th>${esc(t("phone"))}</th><th class="hide-m">${esc(t("registered"))}</th><th class="num">${esc(t("ordersCount"))}</th><th class="num">${esc(t("sum"))}</th><th class="hide-m">${esc(t("lastOrder"))}</th></tr></thead><tbody id="crows"></tbody></table>
      <div class="more" id="cmore" hidden><button class="btn" type="button">${esc(t("loadMore"))}</button></div></div>`;
    let page = 0, timer;
    async function load(p, reset) {
      try {
        const r = await api(`/clients?page=${p}${clientFilter.q ? "&q=" + encodeURIComponent(clientFilter.q) : ""}`); page = p;
        const html = r.clients.map(c => `<tr data-id="${esc(c.id)}" tabindex="0"><td><b>${esc(c.name || "—")}</b>${c.vip ? ' <span class="tag">VIP</span>' : ""}</td><td>${esc(phoneFmt(c.phone))}</td><td class="hide-m">${esc(dt(c.createdAt))}</td>
          <td class="num">${c.orders}</td><td class="num">${esc(money(c.sum))}</td><td class="hide-m">${c.lastOrder ? esc(dt(c.lastOrder)) : "—"}</td></tr>`).join("");
        const tb = $("#crows"); if (!tb) return;
        if (reset) tb.innerHTML = html || `<tr><td colspan="6" class="empty">—</td></tr>`; else tb.insertAdjacentHTML("beforeend", html);
        $("#cmore").hidden = !r.more;
        $$("#crows tr[data-id]").forEach(tr => { tr.onclick = () => { location.hash = "#client/" + tr.dataset.id; }; tr.onkeydown = e => { if (e.key === "Enter") tr.onclick(); }; });
      } catch (err) { if (err.code !== "AUTH_REQUIRED") $("#crows").innerHTML = `<tr><td colspan="6" class="empty">${esc(errText(err.code))}</td></tr>`; }
    }
    $("#cf").addEventListener("input", e => { clearTimeout(timer); timer = setTimeout(() => { clientFilter.q = e.target.value.trim(); load(0, true); }, 250); });
    $("#cf").addEventListener("submit", e => e.preventDefault());
    $("#cmore button").onclick = () => load(page + 1, false);
    load(0, true);
  }
  async function viewClient(id) {
    main().innerHTML = `<div class="empty">…</div>`;
    let d; try { d = await api("/clients/" + encodeURIComponent(id)); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    const c = d.client; lastList = "orders";
    main().innerHTML = `<a class="back" href="#clients">${esc(t("backClients"))}</a>
      <div class="head"><div><h1>${esc(c.name || phoneFmt(c.phone))}${c.vip ? ' <span class="tag">VIP</span>' : ""}</h1><div class="muted"><a href="tel:${esc(c.phone)}">${esc(phoneFmt(c.phone))}</a></div></div></div>
      <div class="kpis"><div class="kpi"><b>${c.orders}</b><span>${esc(t("ordersCount"))}</span></div><div class="kpi"><b>${esc(money(c.sum))}</b><span>${esc(t("sum"))}</span></div></div>
      <div class="grid2"><div class="table-wrap"><table><thead><tr><th>${esc(t("number"))}</th><th>${esc(t("date"))}</th><th>${esc(t("status"))}</th><th class="num">${esc(t("sum"))}</th></tr></thead><tbody>
        ${d.orders.map(o => `<tr data-id="${esc(o.id)}" class="${o.deleted ? "deleted" : ""}"><td><b>${esc(o.number)}</b></td><td>${esc(dt(o.createdAt))}</td><td>${tag(o.status, t("st." + o.status))}</td><td class="num">${esc(money(o.total))}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">${esc(t("empty"))}</td></tr>`}
      </tbody></table></div>
      <div class="panel"><dl class="kv"><dt>${esc(t("registered"))}</dt><dd>${esc(dt(c.createdAt))}</dd><dt>${esc(t("email"))}</dt><dd>${esc(c.email || "—")}</dd><dt>${esc(t("birthday"))}</dt><dd>${esc(c.birthday || "—")}</dd>
        <dt>${esc(t("language"))}</dt><dd>${esc(String(c.language || "").toUpperCase())}</dd><dt>${esc(t("addresses"))}</dt><dd>${(c.addresses || []).map(a => esc(a.text)).join("<br>") || "—"}</dd></dl></div></div>`;
    $$("tr[data-id]", main()).forEach(tr => { tr.onclick = () => { location.hash = "#order/" + tr.dataset.id; }; });
  }

  // ---------- баннеры (ТЗ 1) ----------
  const bannerState = b => { const now = Date.now() / 1000; return !b.active ? "off" : b.startsAt && b.startsAt > now ? "scheduled" : b.endsAt && b.endsAt <= now ? "ended" : "live"; };
  const toLocal = ts => ts ? new Date((ts + 5 * 3600) * 1000).toISOString().slice(0, 16) : "";
  const fromLocal = v => v ? Math.floor(Date.parse(v + ":00Z") / 1000) - 5 * 3600 : null; // поля даты — по времени Ташкента
  async function viewBanners() {
    main().innerHTML = `<div class="empty">…</div>`;
    let r; try { r = await api("/banners"); } catch (err) { if (err.code !== "AUTH_REQUIRED") main().innerHTML = `<div class="empty">${esc(errText(err.code))}</div>`; return; }
    const slotOrder = ["hero", "strip", "popup", "category", "listing"];
    main().innerHTML = `<div class="head"><h1>${esc(t("banners"))}</h1><button class="btn primary" id="addBanner">${esc(t("bannerAdd"))}</button></div>
      ${r.banners.length ? slotOrder.map(slot => { const list = r.banners.filter(b => b.slot === slot); if (!list.length) return "";
        return `<h2>${esc(t("slots." + slot))}</h2><div class="banner-grid">${list.map(b => { const c = b.content[lang] || b.content.ru || {}; const st = bannerState(b);
          return `<button class="banner-card" data-id="${esc(b.id)}">${b.imageDesktop ? `<img src="../${esc(b.imageDesktop)}" alt="">` : `<div class="strip-prev">${esc(c.title || c.text || "")}</div>`}
            <div class="bc-body"><b>${esc(c.title || c.text || "—")}</b><div class="small muted">${["category", "listing"].includes(b.slot) ? esc(b.category ? t("cats." + b.category) : t("allCatalog")) + " · " : ""}${esc(b.langs.join(", ").toUpperCase())} · ${b.startsAt || b.endsAt ? esc((b.startsAt ? dt(b.startsAt) : "…") + " — " + (b.endsAt ? dt(b.endsAt) : "…")) : esc(t("always"))}</div>
            ${tag(st === "live" ? "done" : st === "scheduled" ? "new" : "cancelled", t("bstate." + st))}</div></button>`; }).join("")}</div>`; }).join("") : `<div class="empty panel">${esc(t("noBanners"))}</div>`}`;
    $("#addBanner").onclick = () => bannerDialog(null);
    $$(".banner-card", main()).forEach(el => { el.onclick = () => bannerDialog(r.banners.find(b => b.id === el.dataset.id)); });
  }
  // картинка уменьшается и переводится в WEBP прямо в браузере — на сервер уходит лёгкий файл
  async function prepareImage(file, maxW, maxH) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Object.assign(new Error(), { code: "UPLOAD_TYPE" });
    if (file.size > 25 * 1024 * 1024) throw Object.assign(new Error(), { code: "UPLOAD_TOO_LARGE" });
    const bmp = await createImageBitmap(file), scale = Math.min(1, maxW / bmp.width, maxH / bmp.height);
    const canvas = document.createElement("canvas"); canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    let blob = await new Promise(r => canvas.toBlob(r, "image/webp", 0.86));
    if (!blob || blob.type !== "image/webp") blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.88));
    return { blob, width: canvas.width, height: canvas.height };
  }
  async function uploadFile(file, maxW, maxH) {
    const { blob, width, height } = await prepareImage(file, maxW, maxH);
    const res = await fetch("/api/admin/uploads", { method: "POST", credentials: "same-origin", headers: { "X-SZ-Request": "1", "X-CSRF-Token": csrf, "Content-Type": blob.type, "X-Image-Width": width, "X-Image-Height": height }, body: blob });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(), { code: data.error?.code || "default" });
    return data.upload.path;
  }
  function bannerDialog(b) {
    const langs = ["uz", "ru", "en"], dlg = document.createElement("dialog"); dlg.className = "wide";
    const v = b || { slot: "hero", category: "", content: {}, langs, link: "", imageDesktop: "", imageMobile: "", startsAt: null, endsAt: null, active: true, sort: 0 };
    dlg.innerHTML = `<form method="dialog" id="bf"><h2>${esc(b ? t("edit") : t("bannerAdd"))}</h2>
      <div class="form2"><label>${esc(t("slot"))}<select name="slot">${["hero", "strip", "popup", "category", "listing"].map(s => `<option value="${s}" ${v.slot === s ? "selected" : ""}>${esc(t("slots." + s))}</option>`).join("")}</select></label>
        <label data-only="category listing">${esc(t("category"))}<select name="category"><option value="">${esc(t("allCatalog"))}</option>${["rings", "earrings", "bracelets", "chains", "pendants"].map(c => `<option value="${c}" ${v.category === c ? "selected" : ""}>${esc(t("cats." + c))}</option>`).join("")}</select></label></div>
      <div class="form2" data-hide="strip">${["imageDesktop", "imageMobile"].map(k => `<div class="img-field" data-key="${k}"><span class="lbl">${esc(t(k))}</span><div class="img-box">${v[k] ? `<img src="../${esc(v[k])}" alt="">` : ""}</div>
          <div class="row" style="justify-content:flex-start"><label class="btn file-btn">${esc(t("upload"))}<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label><button type="button" class="btn ghost clear">${esc(t("remove"))}</button></div></div>`).join("")}</div>
      <p class="hint" data-hide="strip" id="sizeHint"></p>
      ${langs.map(l => `<fieldset><legend>${l.toUpperCase()} <label class="inline"><input type="checkbox" name="lang-${l}" ${v.langs.includes(l) ? "checked" : ""}>${esc(t("visible"))}</label></legend>
        <div class="form3"><label>${esc(t("title"))}<input name="title-${l}" maxlength="120" value="${esc(v.content[l]?.title || "")}"></label><label>${esc(t("text"))}<input name="text-${l}" maxlength="300" value="${esc(v.content[l]?.text || "")}"></label><label>${esc(t("button"))}<input name="button-${l}" maxlength="40" value="${esc(v.content[l]?.button || "")}"></label></div></fieldset>`).join("")}
      <label>${esc(t("link"))}<input name="link" maxlength="500" value="${esc(v.link)}" placeholder="catalog.html#rings"></label>
      <div class="form3"><label>${esc(t("startsAt"))}<input type="datetime-local" name="startsAt" value="${toLocal(v.startsAt)}"></label><label>${esc(t("endsAt"))}<input type="datetime-local" name="endsAt" value="${toLocal(v.endsAt)}"></label><label>${esc(t("sort"))}<input type="number" name="sort" value="${v.sort}" min="-999" max="999"></label></div>
      <label class="inline"><input type="checkbox" name="active" ${v.active ? "checked" : ""}>${esc(t("visible"))}</label>
      <p class="error" role="alert"></p>
      <div class="row">${b ? `<button type="button" class="btn danger" id="bdel" style="margin-right:auto">${esc(t("deleteBanner"))}</button>` : ""}<button class="btn" value="cancel" formnovalidate>${esc(t("close"))}</button><button class="btn primary" value="ok">${esc(t("confirm"))}</button></div></form>`;
    document.body.append(dlg);
    const form = $("#bf", dlg), err = $(".error", dlg), images = { imageDesktop: v.imageDesktop, imageMobile: v.imageMobile };
    const limits = { hero: { imageDesktop: [1920, 1100], imageMobile: [1000, 1400] }, category: { imageDesktop: [1600, 800], imageMobile: [1000, 900] }, listing: { imageDesktop: [1600, 600], imageMobile: [1000, 700] }, popup: { imageDesktop: [1000, 1000], imageMobile: [1000, 1000] }, strip: {} };
    const sync = () => { const slot = form.slot.value; $$("[data-only]", form).forEach(el => { el.hidden = !el.dataset.only.split(" ").includes(slot); }); $$("[data-hide]", form).forEach(el => { el.hidden = el.dataset.hide === slot; });
      $("#sizeHint", form).textContent = t("sizeHint." + slot); };
    form.slot.addEventListener("change", sync); sync();
    $$(".img-field", form).forEach(box => {
      const key = box.dataset.key, input = $("input[type=file]", box);
      input.addEventListener("change", async () => {
        const file = input.files[0]; if (!file) return; err.textContent = ""; $(".img-box", box).innerHTML = `<span class="muted">${esc(t("uploading"))}</span>`;
        try { const [w, h] = limits[form.slot.value][key] || [1920, 1400]; images[key] = await uploadFile(file, w, h); $(".img-box", box).innerHTML = `<img src="../${esc(images[key])}" alt="">`; }
        catch (e) { $(".img-box", box).innerHTML = ""; err.textContent = errText(e.code); }
        input.value = "";
      });
      $(".clear", box).onclick = () => { images[key] = ""; $(".img-box", box).innerHTML = ""; };
    });
    $("#bdel", dlg)?.addEventListener("click", async () => {
      if (!confirm(t("deleteBanner") + "?")) return;
      try { await api("/banners/" + b.id, { delete: true }, "PUT"); dlg.close(); toast(t("ok")); viewBanners(); } catch (e) { err.textContent = errText(e.code); }
    });
    form.addEventListener("submit", async (e) => {
      if (e.submitter?.value !== "ok") return;
      e.preventDefault(); err.textContent = "";
      const fd = new FormData(form), content = {};
      langs.forEach(l => { content[l] = { title: fd.get("title-" + l).trim(), text: fd.get("text-" + l).trim(), button: fd.get("button-" + l).trim() }; });
      const body = { slot: fd.get("slot"), category: ["category", "listing"].includes(fd.get("slot")) ? fd.get("category") || "" : "", content, langs: langs.filter(l => fd.get("lang-" + l)), link: fd.get("link").trim(),
        imageDesktop: fd.get("slot") === "strip" ? "" : images.imageDesktop, imageMobile: fd.get("slot") === "strip" ? "" : images.imageMobile,
        startsAt: fromLocal(fd.get("startsAt")), endsAt: fromLocal(fd.get("endsAt")), sort: Number(fd.get("sort")) || 0, active: !!fd.get("active") };
      try { await (b ? api("/banners/" + b.id, body, "PUT") : api("/banners", body)); dlg.close(); toast(t("ok")); viewBanners(); }
      catch (x) { err.textContent = errText(x.code); }
    });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  // ---------- старт ----------
  (async () => {
    applyLang();
    try { const r = await fetch("/api/admin/me", { credentials: "same-origin", cache: "no-store" }); if (r.ok) { const d = await r.json(); csrf = d.csrf; return start(d.staff); } } catch {}
    showLogin();
  })();
  setInterval(() => { if (me && !document.hidden) { refreshSummary(); if (/^#?(orders|problems)?$/.test(location.hash) && !document.activeElement?.matches("input, select, textarea") && !document.querySelector("dialog[open]")) route(); } }, 60000);
})();
