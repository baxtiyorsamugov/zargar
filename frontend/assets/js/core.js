// SOFIZAR — общий модуль для всех страниц: шапка, подвал, переводы, товары, корзина, избранное.
// Данные товаров и заказов — пример; в продакшене придут из API, которое берёт их из 1С.
(() => {
  const SPA = !!window.SZ_SPA; // превью-сборка: все страницы в одном файле, переходы по #

  const CONTACTS = {
    email: "info@sofizar.uz",
    sales: { display: "+998 93 919-99-93", tel: "+998939199993" },
    information: { display: "+998 93 919-99-94", tel: "+998939199994" },
    chorsu: { display: "+998 94 096-99-99", tel: "+998940969999" },
    socials: {
      instagram: "https://www.instagram.com/sofizar_uz/",
      telegram: "https://t.me/sofizarjewellery",
    },
    officeMap: "https://yandex.uz/maps/org/sofizar/122487375595/?ll=69.235063%2C41.374612&z=15",
    chorsuMap: "https://maps.google.com/maps?q=41.326236,69.233635&ll=41.326236,69.233635&z=16",
  };

  /* ---------- Иконки ---------- */
  const ICONS = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
    <symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h3.5l1.6 4.2-2.2 1.4a11 11 0 0 0 6.5 6.5l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z"/></symbol>
    <symbol id="i-instagram" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></symbol>
    <symbol id="i-telegram" viewBox="0 0 24 24"><path d="m21 4-3.5 16-5.8-4.5-3.2 3v-5.3L21 4 3 11l5.5 2.2"/><path d="m8.5 18.5 3.2-3 5.8-6.3"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></symbol>
    <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.2-3.8 4.3-5.5 8-5.5s6.8 1.7 8 5.5"/></symbol>
    <symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"/></symbol>
    <symbol id="i-bag" viewBox="0 0 24 24"><path d="M5 8.5h14l-1.2 11.5H6.2L5 8.5Z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/></symbol>
    <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></symbol>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="i-back" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
    <symbol id="i-gem" viewBox="0 0 24 24"><path d="M6.5 4h11L21 9l-9 11L3 9l3.5-5Z"/><path d="M3 9h18M9 4l3 16 3-16"/></symbol>
    <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 19 6v5.5c0 4.4-3 7.8-7 9.5-4-1.7-7-5.1-7-9.5V6l7-3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/></symbol>
    <symbol id="i-truck" viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 9.5h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></symbol>
    <symbol id="i-store" viewBox="0 0 24 24"><path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12v8h13v-8M10 20v-5h4v5"/></symbol>
    <symbol id="i-gift" viewBox="0 0 24 24"><path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13"/><path d="M12 7c-1.5-3.5-5.5-3.5-5 0M12 7c1.5-3.5 5.5-3.5 5 0"/></symbol>
    <symbol id="i-card" viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/></symbol>
    <symbol id="i-trash" viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/></symbol>
    <symbol id="i-minus" viewBox="0 0 24 24"><path d="M6 12h12"/></symbol>
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></symbol>
    <symbol id="i-home" viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/></symbol>
    <symbol id="i-box" viewBox="0 0 24 24"><path d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5z"/><path d="M4 7.5 12 11l8-3.5M12 11v9"/></symbol>
    <symbol id="i-star" viewBox="0 0 24 24"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></symbol>
    <symbol id="i-map" viewBox="0 0 24 24"><path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/></symbol>
    <symbol id="i-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></symbol>
    <symbol id="i-logout" viewBox="0 0 24 24"><path d="M14 4.5H6v15h8M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/></symbol>
    <symbol id="i-tag" viewBox="0 0 24 24"><path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.5"/></symbol>
    <symbol id="i-chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></symbol>
    <symbol id="i-filter" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
    <symbol id="i-ruler" viewBox="0 0 24 24"><path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="m7 12 2 2M10 9l2 2M13 6l2 2"/></symbol>
    <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
    <symbol id="i-cash" viewBox="0 0 24 24"><rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5v5M17.5 9.5v5"/></symbol>
    <symbol id="i-qr" viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2h4v-4"/></symbol>
    <symbol id="i-spark" viewBox="0 0 24 24"><path d="M12 3.5 13.8 10l6.7 2-6.7 2L12 20.5 10.2 14l-6.7-2 6.7-2z"/></symbol>
    <symbol id="i-pen" viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="m14 7 3 3"/></symbol>
    <symbol id="i-cube" viewBox="0 0 24 24"><path d="M12 3.5 20 8v8l-8 4.5L4 16V8z"/><path d="M4 8l8 4.5L20 8M12 12.5v8"/></symbol>
    <symbol id="i-fire" viewBox="0 0 24 24"><path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 4-10 3 1.5 4.5 4 4.5 6 1-1 1.5-2 1.5-3 2 1.5 3 4.2 3 6.8 0 3.6-2.5 6.2-6.5 6.2Z"/></symbol>
    <symbol id="i-hand" viewBox="0 0 24 24"><path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10V5a1.5 1.5 0 0 1 3 0v6M14 10.5V7a1.5 1.5 0 0 1 3 0v6.5c0 4-2.5 7-6.5 7-2.5 0-4-1.2-5.5-3.5L3.5 13a1.6 1.6 0 0 1 2.6-1.8L8 13.5"/></symbol>
    <symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 16.8v.2"/></symbol>
    <symbol id="i-doc" viewBox="0 0 24 24"><path d="M6 3.5h8l4 4V20.5H6z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6"/></symbol>
    <symbol id="i-license" viewBox="0 0 24 24"><path d="M6 3.5h8l4 4V20.5H6z"/><path d="M14 3.5v4h4M9 10.5h6"/><circle cx="12" cy="15" r="2.2"/><path d="m10.8 17-.6 2.5 1.8-.9 1.8.9-.6-2.5"/></symbol>
    <symbol id="i-bank" viewBox="0 0 24 24"><path d="M3.5 9 12 4l8.5 5zM5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3.5 20h17"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/></symbol>
    <symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2"/></symbol>
  </defs></svg>`;

  /* ---------- Переводы ---------- */
  const T = {
    uz: {
      socialMedia: "Ijtimoiy tarmoqlar",
      officeAddress: "Oʻzbekiston, Toshkent shahri, Olmazor tumani, Chuqursoy koʻchasi, 49-uy",
      taxId: "STIR",
      mainOffice: "Bosh ofis", openMap: "Xaritada ochish", pickupPoint: "Onlayn buyurtmalarni olib ketish joyi",
      chorsuName: "SOFIZAR Chorsu doʻkoni", chorsuAddress: "Toshkent shahri, Chorsu Gold Center, 2-qavat, 47-doʻkon",
      chorsuNote: "Saytdagi onlayn buyurtmalar bu doʻkonda berilmaydi — ularni faqat bosh ofisdan olib ketish mumkin.",
      salesDepartment: "Savdo boʻlimi",
      informationPhone: "Maʼlumot uchun",
      authenticity: "Buyumning aslligini tekshirish",
      authenticityHelp: "Yorliqning orqa tomonidagi artikul va shtrix-kod ostidagi raqamni kiriting — ular rasmda belgilangan.",
      auKicker: "SOFIZAR / aslligini tekshirish", auBandTitle: "Buyumingiz asl ekaniga ishonch hosil qiling", auBandText: "Yorliqdagi artikul va shtrix-kod raqamini kiriting — SOFIZAR bazasidan darhol tekshiramiz.",
      auArticle: "Artikul", auSeries: "Shtrix-kod raqami", auSubmit: "Tekshirish", auBusy: "Tekshirilmoqda…", auWhere: "Raqamlar yorliqning qayerida?", auEmpty: "Artikul va shtrix-kod raqamini kiriting",
      auOkTitle: "Buyumning aslligi tasdiqlandi", auOkText: (type, probe) => `${type}${probe ? `, oltin ${probe}` : ""} — SOFIZARning asl buyumi`, auTypes: { rings: "Uzuk", earrings: "Sirgʻa", bracelets: "Bilaguzuk", chains: "Zanjir", pendants: "Kulon" }, auItem: "Zargarlik buyumi",
      auWeight: "Vazni", auProbe: "Proba", auColor: "Oltin rangi", auSize: "Oʻlchami", auChecked: (d) => `Tekshirildi: ${d}`, auOther: "Boshqa buyumni tekshirish", auAgain: "Qayta tekshirish", auContact: "Biz bilan bogʻlanish",
      auNote: "Buyumni SOFIZAR rasmiy sotuvchisidan olgan boʻlsangiz, aniqlashtirishga yordam beramiz:",
      auErr: {
        SERIES_NOT_FOUND: ["Buyum topilmadi", "Bunday shtrix-kodli buyumni topmadik. Yorliqning orqa tomonidagi raqamni tekshiring."],
        ARTICLE_MISMATCH: ["Artikul mos kelmadi", "Bu shtrix-kod boshqa artikulga tegishli. Yorliqdagi artikulni tekshiring."],
        RATE_LIMIT: ["Juda koʻp urinish", "Bir daqiqadan soʻng qayta urinib koʻring."],
        SERVICE_UNAVAILABLE: ["Tekshirib boʻlmadi", "Xizmat vaqtincha ishlamayapti. Bu buyumingiz asl emasligini bildirmaydi — birozdan soʻng qayta urinib koʻring."],
      },
      authenticityPhoto: "Artikul va shtrix-kod koʻrsatilgan SOFIZAR yorligʻi namunasi",
      closeDialog: "Yopish",
      backTop: "Sahifa boshiga",
      chooseRegion: "Hududni tanlang", stores: "Doʻkonlar", delivery: "Yetkazib berish", payment: "Toʻlov usullari", warranty: "Parvarish va kafolat",
      about: "Biz haqimizda", contact: "Aloqa", searchLabel: "Qidiruv", searchPh: "Uzuk, sirgʻa, zanjir...",
      account: "Kabinet", favs: "Sevimlilar", cart: "Savat", catalog: "Katalog", home: "Bosh sahifa",
      c_rings: "Uzuklar", c_earrings: "Sirgʻalar", c_bracelets: "Bilaguzuklar", c_chains: "Zanjirlar",
      c_pendants: "Kulonlar", c_sets: "Toʻplamlar", c_gifts: "Sovgʻalar",
      newItems: "Yangi mahsulotlar", sales: "Aksiyalar", info: "Maʼlumot",
      legalInfo: "Huquqiy maʼlumot", publicOffer: "Ommaviy oferta", privacyPolicy: "Maxfiylik siyosati", legalLangNote: "Hujjat rus tilida eʼlon qilingan.", consentPre: "Men ", consentAnd: " va ", consentPost: " shartlariga roziman", consentRequired: "Buyurtma berish uchun oferta va maxfiylik siyosatiga rozilik bildiring.", licensesDocs: "Litsenziya va hujjatlar", requisites: "Kompaniya rekvizitlari", payMethodsTitle: "Toʻlov usullari", securePay: "Bank kartalari orqali xavfsiz toʻlov",
      footerAbout: "SOFIZAR — Oʻzbekistonning zargarlik brendi. 25 yildan ortiq tajriba va zamonaviy texnologiyalar.",
      demo: "",
      p1: "Burama uzuk", p2: "Tomchi sirgʻalar", p3: "Tomchi marjonli zanjir", p4: "Zanjir bilaguzuk",
      gold: "Oltin 585", items: "ta", sum: "soʻm", size: "Razmer",
      addFav: "Sevimlilarga qoʻshildi", delFav: "Sevimlilardan olib tashlandi", addCart: "Savatga qoʻshildi", outOfStock: "Sotuvda yoʻq", preorder: "Buyurtmaga · 10 ish kunigacha", priceFrom: (s) => `${s} dan`, weightLabel: "Vazni va narxi", sizePreorder: "buyurtmaga", lineWeight: (w) => `vazni ${w}`, lineGone: "Bu vazndagi buyum qolmadi — boshqasini tanlang yoki buyurtma bering", preorderSizeNote: (s) => `Razmer ${s} — buyurtma asosida 10 ish kunigacha`, preorderNote: "Hozir mavjud emas — buyurtma asosida 10 ish kunigacha tayyorlaymiz", preorderAdded: "Buyurtmaga qoʻshildi: tayyorlash 10 ish kunigacha", preorderCart: "Savatda buyurtma asosidagi buyumlar bor: toʻlovdan soʻng 10 ish kunigacha tayyor boʻladi.", showMore: (n, left) => `Yana ${n} ta koʻrsatish (${left})`, goCart: "Savatga oʻtish",
      m_yellow: "Sariq oltin", m_white: "Oq oltin", m_rose: "Qizil oltin", m_silver: "Kumush",
      fMetal: "Metall", forBuyers: "Xaridorlarga", faq: "Savol-javob", aboutNav: "Biz haqimizda", newShort: "Yangi", pending: "",
      months: ["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"],
      // главная
      kicker: "Yangi kolleksiya 2026", heroTitle: "Sifat, zamonaviy ijroda namoyon",
      heroSub: "Oltin 585 dan zargarlik buyumlari. Har biri oʻz zavodimizda yaratilgan.",
      ctaCollection: "Kolleksiyani koʻrish", ctaStore: "Doʻkonni topish", popularCats: "Mashhur kategoriyalar",
      tabNew: "Yangi", tabPopular: "Ommabop", tabSale: "Chegirmalar", tagNew: "Yangi",
      collections: "Kolleksiyalar", viewAll: "Barchasini koʻrish", collTitle: "Oltin uygʻunlik",
      worldTitle: "SOFIZAR olami", viewJewelry: "Buyumlarni koʻrish", prevCollection: "Oldingi kolleksiya", nextCollection: "Keyingi kolleksiya",
      playFilm: "Slaydlarni avtomatik almashtirish", pauseFilm: "Slaydlarni avtomatik almashtirishni toʻxtatish", showFilm: "Bannerni koʻrsatish",
      prevFilm: "Oldingi banner", nextFilm: "Keyingi banner",
      seasons: [
        ["Bahor", "Bahor kolleksiyasi", "Nozik uslub va bahor nafisligi."],
        ["Yangi yil", "Yangi yil kolleksiyasi", "Bayramona kayfiyat va nafis sovgʻalar."],
        ["8-mart", "8-mart kolleksiyasi", "Ayollarga bagʻishlangan nafis sovgʻalar."],
        ["Tugʻilgan kun", "Tugʻilgan kun kolleksiyasi", "Unutilmas kun uchun nafis sovgʻalar."],
      ],
      collText: "Har kuni taqish uchun yumshoq shakllar: uzuklar, bilaguzuklar va zanjirlar bitta uslubda.",
      factory: "Bizning zavod",
      factoryText: "25 yildan ortiq tajriba, zamonaviy texnologiyalar va zargarlik sanʼatiga eʼtibor. Har bir buyum ishlab chiqarishdan tortib vitrinagacha nazoratdan oʻtadi.",
      statYears: "yillik tajriba", statOrigin: "tariximiz boshlangan yil", statBrand: "Oʻzbekistonda SOFIZAR", aboutFactory: "SOFIZAR tarixi",
      empty: "Hech narsa topilmadi. Boshqa soʻz bilan qidirib koʻring.",
      b: [["Oʻz ishlab chiqarishimiz", "Har bir detalga eʼtibor"], ["Oltin 585", "Zamonaviy texnologiyalar"],
          ["Yetkazib berish", "Oʻzbekiston boʻylab"], ["Sovgʻa qadoqlash", "Har bir buyurtma uchun"], ["Qulay toʻlov", "Onlayn, karta orqali"]],
      // корзина
      cartTitle: "Savat", cartSub: (n, s) => `${n} ta mahsulot, ${s}`, cartEmptySub: "Savatingiz hozircha boʻsh",
      continueShop: "Xaridni davom ettirish", toFav: "Sevimlilarga", remove: "Oʻchirish", removed: "Savatdan olib tashlandi", undo: "Qaytarish",
      removeOne: "Savatdan bir dona olib tashlash",
      qty: "Soni", receive: "Qabul qilish usuli", pickup: "Bosh ofisdan olib ketish", pickupNote: "Bepul, ertaga tayyor",
      courier: "Kuryer orqali", courierNote: "Oʻzbekiston boʻylab bepul, 2–3 kun", pickStore: "Olib ketish manzili",
      address: "Manzil", addressPh: "Koʻcha, uy", mapTitle: "Yetkazib berish nuqtasini xaritada belgilang", mapSearchPh: "Koʻcha, uy yoki moʻljal", mapFind: "Topish", mapLocate: "Mening joylashuvim", mapSearching: "Qidirilmoqda…", mapNotFound: "Hech narsa topilmadi — xaritani surib nuqtani belgilang", mapError: "Qidiruv ishlamadi. Xaritani surib nuqtani belgilang", mapNoGeo: "Joylashuvni aniqlab boʻlmadi — xaritada belgilang", mapOutOfZone: "Yetkazib berish Oʻzbekiston boʻylab. Bu manzil uchun menejer siz bilan bogʻlanadi", addrFlat: "Xonadon, podyezd, qavat", addrFlatPh: "Masalan, 2-podyezd, 5-qavat, 18-xonadon", mapPointRequired: "Xaritada yetkazib berish nuqtasini belgilang",
      summary: "Buyurtma", subtotal: "Mahsulotlar", discount: "Chegirma", deliveryCost: "Yetkazib berish", free: "Bepul", total: "Jami",
      promo: "Promokod", promoPh: "Masalan, SOFIZAR10", apply: "Qoʻllash", promoOk: "Promokod qoʻllandi: −10%", promoBad: "Bunday promokod yoʻq. Tekshirib qayta kiriting.",
      checkout: "Buyurtma berish", payNote: "Buyurtma faqat onlayn toʻlovdan soʻng qabul qilinadi: Uzcard, Humo yoki Visa karta orqali.", payClosed: "Buyurtma berish onlayn toʻlov bilan birga ochiladi — tez orada.",
      bonusEarn: (n) => `Bu buyurtma uchun +${n} bonus ball`,
      emptyTitle: "Savat boʻsh", emptyText: "Yoqqan buyumni savatga qoʻshing, u shu yerda paydo boʻladi.", toCatalog: "Katalogga oʻtish",
      recommend: "Sizga yoqishi mumkin",
      coTitle: "Buyurtmani tasdiqlash", coName: "Ismingiz", coPhone: "Telefon", coPhoneHint: "Buyurtmani tasdiqlash uchun qoʻngʻiroq qilamiz",
      coPhoneErr: "Raqamni toʻliq kiriting: +998 va 9 ta raqam", coNameErr: "Ismingizni kiriting", coComment: "Izoh", coCommentPh: "Masalan, sovgʻa qadoqlash kerak",
      cancel: "Bekor qilish", confirm: "Tasdiqlash", doneTitle: "Buyurtma qabul qilindi", doneTextSplit: (id) => `Buyurtma raqami ${id}. Mavjud buyumlar va buyurtma asosidagilar alohida rasmiylashtiriladi. Menejer 15 daqiqa ichida qoʻngʻiroq qiladi.`, doneText: (id) => `Buyurtma raqami ${id}. Menejer 15 daqiqa ichida qoʻngʻiroq qiladi.`,
      toOrders: "Buyurtmalarimga oʻtish", demoNote: "Namoyish: buyurtma faqat shu brauzerda saqlanadi.",
      // кабинет
      hello: (n) => `Salom, ${n}!`, accSub: "Buyurtmalar, bonuslar va shaxsiy maʼlumotlar bir joyda",
      overview: "Umumiy", orders: "Buyurtmalar", bonus: "Bonuslar", addresses: "Manzillar", profile: "Profil", logout: "Chiqish",
      activeOrders: "Faol buyurtmalar", activeOrdersSub: "tayyorlanmoqda yoki yoʻlda", bonusPts: "Bonus ballar", bonusPtsSub: "1 ball = 1 soʻm",
      favCount: "Sevimlilar", favCountSub: "saqlangan buyumlar", recentOrders: "Oxirgi buyurtmalar", allOrders: "Barcha buyurtmalar",
      tabActive: "Faol", tabHistory: "Tarix", order: "Buyurtma", pieces: (n) => `${n} ta mahsulot`,
      st_pay: "Toʻlov kutilmoqda", st_new: "Qabul qilindi", st_prep: "Tayyorlanmoqda", st_ready: "Bosh ofisda kutmoqda", st_way: "Yoʻlda", st_done: "Topshirildi", st_cancel: "Bekor qilindi",
      steps: ["Qabul qilindi", "Tayyorlanmoqda", "Tayyor", "Topshirildi"],
      repeat: "Qayta buyurtma", orderItems: "Tarkibi", noOrders: "Faol buyurtmalar yoʻq. Yangi mahsulotlarni koʻrib chiqing.",
      favEmpty: "Sevimlilar roʻyxati boʻsh. Mahsulot kartochkasidagi yurakchani bosing.",
      level: "Daraja", lvlSilver: "Kumush", lvlGold: "Oltin", toNext: (n) => `Oltin darajagacha ${n} ball`,
      bonusHint: "Har bir xariddan 1% ball qaytadi. Ballar bilan keyingi buyurtmaning 30% gacha toʻlash mumkin.",
      bonusHistory: "Ballar tarixi", earnFor: (id) => `${id} buyurtmasi uchun`, spentOn: (id) => `${id} buyurtmasida ishlatildi`, birthday: "Tugʻilgan kun sovgʻasi",
      addAddress: "Manzil qoʻshish", addrTitle: "Nomi", addrTitlePh: "Uy, ish...", save: "Saqlash", saved: "Saqlandi", mainAddr: "Asosiy",
      firstName: "Ism", lastName: "Familiya", email: "Email", bday: "Tugʻilgan sana", lang: "Til", notify: "Xabarnomalar",
      notifySms: "Buyurtma holati haqida SMS", notifyTg: "Telegram orqali yangi kolleksiyalar", saveProfile: "Oʻzgarishlarni saqlash",
      logoutDemo: "Namoyish rejimida chiqish oʻchirilgan",
    },
    ru: {
      socialMedia: "Социальные сети",
      officeAddress: "Узбекистан, город Ташкент, Алмазарский район, ул. Чукурскай, 49",
      taxId: "ИНН",
      mainOffice: "Главный офис", openMap: "Открыть на карте", pickupPoint: "Пункт самовывоза онлайн-заказов",
      chorsuName: "Магазин SOFIZAR Чорсу", chorsuAddress: "Ташкент, Chorsu Gold Center, 2-й этаж, магазин 47",
      chorsuNote: "Онлайн-заказы с сайта в этом магазине не выдаются — их можно забрать только в главном офисе.",
      salesDepartment: "Отдел продаж",
      informationPhone: "Для информации",
      authenticity: "Проверка подлинности",
      authenticityHelp: "Введите артикул и номер под штрихкодом с обратной стороны бирки — на фото они обведены.",
      auKicker: "SOFIZAR / проверка подлинности", auBandTitle: "Убедитесь, что ваше украшение подлинное", auBandText: "Введите артикул и номер штрихкода с бирки — сразу сверим их с базой SOFIZAR.",
      auArticle: "Артикул", auSeries: "Номер штрихкода", auSubmit: "Проверить", auBusy: "Проверяем…", auWhere: "Где эти номера на бирке?", auEmpty: "Введите артикул и номер штрихкода",
      auOkTitle: "Подлинность подтверждена", auOkText: (type, probe) => `${type}${probe ? `, золото ${probe}` : ""} — оригинальное изделие SOFIZAR`, auTypes: { rings: "Кольцо", earrings: "Серьги", bracelets: "Браслет", chains: "Цепь", pendants: "Кулон" }, auItem: "Украшение",
      auWeight: "Масса", auProbe: "Проба", auColor: "Цвет золота", auSize: "Размер", auChecked: (d) => `Проверено ${d}`, auOther: "Проверить другое изделие", auAgain: "Проверить снова", auContact: "Связаться с нами",
      auNote: "Если вы приобрели изделие у официального продавца SOFIZAR, мы поможем разобраться:",
      auErr: {
        SERIES_NOT_FOUND: ["Изделие не найдено", "Мы не нашли украшение с таким штрихкодом. Проверьте номер на обратной стороне бирки."],
        ARTICLE_MISMATCH: ["Артикул не совпадает", "Этот штрихкод относится к другому артикулу. Проверьте артикул на бирке."],
        RATE_LIMIT: ["Слишком много проверок", "Подождите минуту и попробуйте ещё раз."],
        SERVICE_UNAVAILABLE: ["Не удалось проверить", "Проверка временно недоступна. Это не значит, что изделие не подлинное, — попробуйте чуть позже."],
      },
      authenticityPhoto: "Пример бирки SOFIZAR с артикулом и штрихкодом",
      closeDialog: "Закрыть",
      backTop: "Наверх",
      chooseRegion: "Выберите регион", stores: "Магазины", delivery: "Доставка", payment: "Способы оплаты", warranty: "Уход и гарантия",
      about: "О нас", contact: "Контакты", searchLabel: "Поиск", searchPh: "Кольцо, серьги, цепь...",
      account: "Кабинет", favs: "Избранное", cart: "Корзина", catalog: "Каталог", home: "Главная",
      c_rings: "Кольца", c_earrings: "Серьги", c_bracelets: "Браслеты", c_chains: "Цепи",
      c_pendants: "Кулоны", c_sets: "Комплекты", c_gifts: "Подарки",
      newItems: "Новинки", sales: "Акции", info: "Информация",
      legalInfo: "Правовая информация", publicOffer: "Публичная оферта", privacyPolicy: "Политика конфиденциальности", legalLangNote: "", consentPre: "Я принимаю условия ", consentAnd: " и ", consentPost: "", consentRequired: "Чтобы оформить заказ, примите условия оферты и политики конфиденциальности.", licensesDocs: "Лицензии и документы", requisites: "Реквизиты компании", payMethodsTitle: "Способы оплаты", securePay: "Безопасная оплата банковскими картами",
      footerAbout: "SOFIZAR — ювелирный бренд Узбекистана. Более 25 лет опыта и современные технологии.",
      demo: "",
      p1: "Кольцо-переплетение", p2: "Серьги-капли", p3: "Цепь с подвеской-каплей", p4: "Браслет-цепь",
      gold: "Золото 585", items: "шт.", sum: "сум", size: "Размер",
      addFav: "Добавлено в избранное", delFav: "Убрано из избранного", addCart: "Добавлено в корзину", outOfStock: "Нет в наличии", preorder: "Под заказ · до 10 рабочих дней", priceFrom: (s) => `от ${s}`, weightLabel: "Вес и цена", sizePreorder: "под заказ", lineWeight: (w) => `вес ${w}`, lineGone: "Изделия этого веса больше нет — выберите другое или оформите под заказ", preorderSizeNote: (s) => `Размер ${s} — под заказ, до 10 рабочих дней`, preorderNote: "Нет в наличии — изготовим под заказ до 10 рабочих дней", preorderAdded: "Добавлено под заказ: изготовление до 10 рабочих дней", preorderCart: "В корзине есть изделия под заказ: заказ будет готов до 10 рабочих дней после оплаты.", showMore: (n, left) => `Показать ещё ${n} (осталось ${left})`, goCart: "Перейти в корзину",
      m_yellow: "Жёлтое золото", m_white: "Белое золото", m_rose: "Красное золото", m_silver: "Серебро",
      fMetal: "Металл", forBuyers: "Покупателям", faq: "Вопросы и ответы", aboutNav: "О нас", newShort: "Новинки", pending: "",
      months: ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"],
      kicker: "Новая коллекция 2026", heroTitle: "Качество в современном исполнении",
      heroSub: "Украшения из золота 585. Каждое создано на нашем собственном заводе.",
      ctaCollection: "Смотреть коллекцию", ctaStore: "Найти магазин", popularCats: "Популярные категории",
      tabNew: "Новые", tabPopular: "Популярные", tabSale: "Скидки", tagNew: "Новинка",
      collections: "Коллекции", viewAll: "Смотреть все", collTitle: "Золотая гармония",
      worldTitle: "Мир SOFIZAR", viewJewelry: "Смотреть украшения", prevCollection: "Предыдущая коллекция", nextCollection: "Следующая коллекция",
      playFilm: "Запустить автопрокрутку слайдов", pauseFilm: "Приостановить автопрокрутку слайдов", showFilm: "Показать баннер",
      prevFilm: "Предыдущий баннер", nextFilm: "Следующий баннер",
      seasons: [
        ["Весна", "Весенняя коллекция", "Украшения с лёгким весенним настроением."],
        ["Новый год", "Новогодняя коллекция", "Украшения и подарки к зимним праздникам."],
        ["8 марта", "Коллекция к 8 Марта", "Украшения в подарок близким."],
        ["День рождения", "Ко дню рождения", "Украшения для особенного дня."],
      ],
      collText: "Мягкие формы на каждый день: кольца, браслеты и цепи в одном стиле.",
      factory: "Наш завод",
      factoryText: "Более 25 лет опыта, современные технологии и внимание к ювелирному мастерству. Каждое изделие проходит контроль от производства до витрины.",
      statYears: "лет опыта", statOrigin: "начало нашей истории", statBrand: "SOFIZAR в Узбекистане", aboutFactory: "История SOFIZAR",
      empty: "Ничего не нашлось. Попробуйте другое слово.",
      b: [["Собственное производство", "Внимание к деталям"], ["Золото 585", "Современные технологии"],
          ["Доставка", "По всему Узбекистану"], ["Подарочная упаковка", "К каждому заказу"], ["Удобная оплата", "Онлайн, картой"]],
      cartTitle: "Корзина", cartSub: (n, s) => `${n} шт. на ${s}`, cartEmptySub: "В корзине пока ничего нет",
      continueShop: "Продолжить покупки", toFav: "В избранное", remove: "Удалить", removed: "Убрано из корзины", undo: "Вернуть",
      removeOne: "Убрать одну штуку из корзины",
      qty: "Количество", receive: "Способ получения", pickup: "Самовывоз из главного офиса", pickupNote: "Бесплатно, будет готово завтра",
      courier: "Курьером", courierNote: "Бесплатно по всему Узбекистану, 2–3 дня", pickStore: "Адрес самовывоза",
      address: "Адрес", addressPh: "Улица, дом", mapTitle: "Укажите точку доставки на карте", mapSearchPh: "Улица, дом или ориентир", mapFind: "Найти", mapLocate: "Моё местоположение", mapSearching: "Ищем…", mapNotFound: "Ничего не нашли — подвиньте карту и поставьте точку", mapError: "Поиск не сработал. Подвиньте карту и поставьте точку", mapNoGeo: "Не удалось определить местоположение — укажите точку на карте", mapOutOfZone: "Доставляем по Узбекистану. По этому адресу менеджер свяжется с вами", addrFlat: "Квартира, подъезд, этаж", addrFlatPh: "Например, подъезд 2, этаж 5, кв. 18", mapPointRequired: "Укажите точку доставки на карте",
      summary: "Ваш заказ", subtotal: "Товары", discount: "Скидка", deliveryCost: "Доставка", free: "Бесплатно", total: "Итого",
      promo: "Промокод", promoPh: "Например, SOFIZAR10", apply: "Применить", promoOk: "Промокод применён: −10%", promoBad: "Такого промокода нет. Проверьте и введите снова.",
      checkout: "Оформить заказ", payNote: "Заказ принимается только после онлайн-оплаты картой Uzcard, Humo или Visa.", payClosed: "Оформление заказа откроется вместе с онлайн-оплатой — совсем скоро.",
      bonusEarn: (n) => `+${n} бонусных баллов за этот заказ`,
      emptyTitle: "Корзина пуста", emptyText: "Добавьте понравившееся украшение, и оно появится здесь.", toCatalog: "Перейти в каталог",
      recommend: "Вам может понравиться",
      coTitle: "Подтверждение заказа", coName: "Ваше имя", coPhone: "Телефон", coPhoneHint: "Позвоним, чтобы подтвердить заказ",
      coPhoneErr: "Введите номер полностью: +998 и 9 цифр", coNameErr: "Введите имя", coComment: "Комментарий", coCommentPh: "Например, нужна подарочная упаковка",
      cancel: "Отмена", confirm: "Подтвердить", doneTitle: "Заказ принят", doneTextSplit: (id) => `Номер заказа ${id}. Изделия в наличии и изделия под заказ оформим отдельно. Менеджер позвонит в течение 15 минут.`, doneText: (id) => `Номер заказа ${id}. Менеджер позвонит в течение 15 минут.`,
      toOrders: "К моим заказам", demoNote: "Демо: заказ сохраняется только в этом браузере.",
      hello: (n) => `Здравствуйте, ${n}!`, accSub: "Заказы, бонусы и личные данные в одном месте",
      overview: "Обзор", orders: "Заказы", bonus: "Бонусы", addresses: "Адреса", profile: "Профиль", logout: "Выйти",
      activeOrders: "Активные заказы", activeOrdersSub: "собираются или в пути", bonusPts: "Бонусные баллы", bonusPtsSub: "1 балл = 1 сум",
      favCount: "Избранное", favCountSub: "сохранённых украшений", recentOrders: "Последние заказы", allOrders: "Все заказы",
      tabActive: "Активные", tabHistory: "История", order: "Заказ", pieces: (n) => `${n} шт.`,
      st_pay: "Ждёт оплаты", st_new: "Принят", st_prep: "Собирается", st_ready: "Ждёт в главном офисе", st_way: "В пути", st_done: "Получен", st_cancel: "Отменён",
      steps: ["Принят", "Собирается", "Готов", "Получен"],
      repeat: "Повторить заказ", orderItems: "Состав", noOrders: "Активных заказов нет. Загляните в новинки.",
      favEmpty: "В избранном пока пусто. Нажмите на сердечко на карточке товара.",
      level: "Уровень", lvlSilver: "Серебряный", lvlGold: "Золотой", toNext: (n) => `До золотого уровня ${n} баллов`,
      bonusHint: "С каждой покупки возвращаем 1% баллами. Баллами можно оплатить до 30% следующего заказа.",
      bonusHistory: "История баллов", earnFor: (id) => `За заказ ${id}`, spentOn: (id) => `Списано в заказе ${id}`, birthday: "Подарок ко дню рождения",
      addAddress: "Добавить адрес", addrTitle: "Название", addrTitlePh: "Дом, работа...", save: "Сохранить", saved: "Сохранено", mainAddr: "Основной",
      firstName: "Имя", lastName: "Фамилия", email: "Email", bday: "Дата рождения", lang: "Язык", notify: "Уведомления",
      notifySms: "SMS о статусе заказа", notifyTg: "Новые коллекции в Telegram", saveProfile: "Сохранить изменения",
      logoutDemo: "В демо-режиме выход отключён",
    },
    en: {
      socialMedia: "Social media",
      officeAddress: "49 Chuqursoy Street, Olmazor District, Tashkent, Uzbekistan",
      taxId: "Tax ID",
      mainOffice: "Head office", openMap: "Open in maps", pickupPoint: "Pickup point for online orders",
      chorsuName: "SOFIZAR Chorsu store", chorsuAddress: "Chorsu Gold Center, 2nd floor, shop 47, Tashkent",
      chorsuNote: "Online orders cannot be collected at this store — pickup is at the head office only.",
      salesDepartment: "Sales department",
      informationPhone: "Information",
      authenticity: "Check authenticity",
      authenticityHelp: "Enter the item number and the number under the barcode from the back of the tag — both are circled in the photo.",
      auKicker: "SOFIZAR / authenticity check", auBandTitle: "Make sure your jewelry is genuine", auBandText: "Enter the item number and barcode number from the tag, and we will check them against SOFIZAR records.",
      auArticle: "Item number", auSeries: "Barcode number", auSubmit: "Check", auBusy: "Checking…", auWhere: "Where are these on the tag?", auEmpty: "Enter the item number and barcode number",
      auOkTitle: "Authenticity confirmed", auOkText: (type, probe) => `${type}${probe ? `, ${probe} gold` : ""} — a genuine SOFIZAR piece`, auTypes: { rings: "Ring", earrings: "Earrings", bracelets: "Bracelet", chains: "Chain", pendants: "Pendant" }, auItem: "Jewelry",
      auWeight: "Weight", auProbe: "Fineness", auColor: "Gold color", auSize: "Size", auChecked: (d) => `Checked ${d}`, auOther: "Check another item", auAgain: "Check again", auContact: "Contact us",
      auNote: "If you bought this piece from an official SOFIZAR seller, we will help you sort it out:",
      auErr: {
        SERIES_NOT_FOUND: ["Item not found", "We could not find a piece with this barcode. Please check the number on the back of the tag."],
        ARTICLE_MISMATCH: ["Item number does not match", "This barcode belongs to a different item number. Please check the item number on the tag."],
        RATE_LIMIT: ["Too many checks", "Please wait a minute and try again."],
        SERVICE_UNAVAILABLE: ["Could not check", "The check is temporarily unavailable. This does not mean your piece is not genuine — please try again later."],
      },
      authenticityPhoto: "Example SOFIZAR tag showing an item number and barcode",
      closeDialog: "Close",
      backTop: "Back to top",
      chooseRegion: "Choose a region", stores: "Stores", delivery: "Delivery", payment: "Payment", warranty: "Care & warranty",
      about: "About us", contact: "Contact", searchLabel: "Search", searchPh: "Ring, earrings, chain...",
      account: "Account", favs: "Favorites", cart: "Bag", catalog: "Catalog", home: "Home",
      c_rings: "Rings", c_earrings: "Earrings", c_bracelets: "Bracelets", c_chains: "Chains",
      c_pendants: "Pendants", c_sets: "Sets", c_gifts: "Gifts",
      newItems: "New arrivals", sales: "Offers", info: "Information",
      legalInfo: "Legal information", publicOffer: "Public offer", privacyPolicy: "Privacy policy", legalLangNote: "This document is published in Russian.", consentPre: "I accept the ", consentAnd: " and the ", consentPost: "", consentRequired: "To place an order, please accept the public offer and the privacy policy.", licensesDocs: "Licenses & documents", requisites: "Company details", payMethodsTitle: "Payment methods", securePay: "Secure payment by bank card",
      footerAbout: "SOFIZAR is a jewelry brand from Uzbekistan, bringing together over 25 years of experience and modern technology.",
      demo: "",
      p1: "Twist ring", p2: "Drop hoop earrings", p3: "Drop pendant necklace", p4: "Chain bracelet",
      gold: "585 gold", items: "items", sum: "UZS", size: "Size",
      addFav: "Added to favorites", delFav: "Removed from favorites", addCart: "Added to bag", outOfStock: "Out of stock", preorder: "Made to order · up to 10 working days", priceFrom: (s) => `from ${s}`, weightLabel: "Weight and price", sizePreorder: "to order", lineWeight: (w) => `weight ${w}`, lineGone: "No more pieces of this weight — pick another or pre-order", preorderSizeNote: (s) => `Size ${s} — made to order within 10 working days`, preorderNote: "Out of stock — made to order within 10 working days", preorderAdded: "Added as a pre-order: made within 10 working days", preorderCart: "Your bag has made-to-order pieces: the order will be ready within 10 working days after payment.", showMore: (n, left) => `Show ${n} more (${left} left)`, goCart: "Go to bag",
      m_yellow: "Yellow gold", m_white: "White gold", m_rose: "Rose gold", m_silver: "Silver",
      fMetal: "Metal", forBuyers: "Customer info", faq: "FAQ", aboutNav: "About us", newShort: "New in", pending: "",
      months: ["January","February","March","April","May","June","July","August","September","October","November","December"],
      kicker: "New collection 2026", heroTitle: "Quality in a modern form",
      heroSub: "Jewelry in 585 gold. Every piece is made at our own factory.",
      ctaCollection: "Explore the collection", ctaStore: "Find a store", popularCats: "Popular categories",
      tabNew: "New", tabPopular: "Popular", tabSale: "On sale", tagNew: "New",
      collections: "Collections", viewAll: "View all", collTitle: "Golden harmony",
      worldTitle: "The world of SOFIZAR", viewJewelry: "Explore jewelry", prevCollection: "Previous collection", nextCollection: "Next collection",
      playFilm: "Start automatic slide rotation", pauseFilm: "Pause automatic slide rotation", showFilm: "Show banner",
      prevFilm: "Previous banner", nextFilm: "Next banner",
      seasons: [
        ["Spring", "Spring collection", "Delicate jewelry with a touch of spring."],
        ["New Year", "New Year collection", "Jewelry and gifts for the festive season."],
        ["March 8", "March 8 collection", "Jewelry to celebrate the women in your life."],
        ["Birthday", "Birthday collection", "Jewelry for a special day."],
      ],
      collText: "Soft shapes for every day: rings, bracelets and chains in one style.",
      factory: "Our factory",
      factoryText: "Over 25 years of experience, modern technology and care for the jeweler's craft. Every piece is checked from production to the showcase.",
      statYears: "years of experience", statOrigin: "our story began", statBrand: "SOFIZAR in Uzbekistan", aboutFactory: "The SOFIZAR story",
      empty: "Nothing found. Try another word.",
      b: [["Own production", "Attention to detail"], ["585 gold", "Modern technology"],
          ["Delivery", "Across Uzbekistan"], ["Gift wrapping", "With every order"], ["Easy payment", "Online, by card"]],
      cartTitle: "Bag", cartSub: (n, s) => `${n} items, ${s}`, cartEmptySub: "Your bag is empty for now",
      continueShop: "Continue shopping", toFav: "Save to favorites", remove: "Remove", removed: "Removed from bag", undo: "Undo",
      removeOne: "Remove one from bag",
      qty: "Quantity", receive: "How to receive", pickup: "Pick up at the head office", pickupNote: "Free, ready tomorrow",
      courier: "Courier", courierNote: "Free across Uzbekistan, 2–3 days", pickStore: "Pickup address",
      address: "Address", addressPh: "Street, building", mapTitle: "Mark the delivery point on the map", mapSearchPh: "Street, building or landmark", mapFind: "Find", mapLocate: "My location", mapSearching: "Searching…", mapNotFound: "Nothing found — move the map to set the point", mapError: "Search failed. Move the map to set the point", mapNoGeo: "Could not get your location — set the point on the map", mapOutOfZone: "We deliver across Uzbekistan. A manager will contact you about this address", addrFlat: "Apartment, entrance, floor", addrFlatPh: "E.g. entrance 2, floor 5, apt 18", mapPointRequired: "Mark the delivery point on the map",
      summary: "Your order", subtotal: "Items", discount: "Discount", deliveryCost: "Delivery", free: "Free", total: "Total",
      promo: "Promo code", promoPh: "For example, SOFIZAR10", apply: "Apply", promoOk: "Promo code applied: −10%", promoBad: "This promo code doesn't exist. Check it and try again.",
      checkout: "Place order", payNote: "Orders are accepted only after online payment by Uzcard, Humo or Visa card.", payClosed: "Checkout opens together with online payment — very soon.",
      bonusEarn: (n) => `+${n} bonus points for this order`,
      emptyTitle: "Your bag is empty", emptyText: "Add a piece you like and it will show up here.", toCatalog: "Go to catalog",
      recommend: "You may also like",
      coTitle: "Confirm your order", coName: "Your name", coPhone: "Phone", coPhoneHint: "We'll call to confirm the order",
      coPhoneErr: "Enter the full number: +998 and 9 digits", coNameErr: "Enter your name", coComment: "Comment", coCommentPh: "For example, gift wrapping needed",
      cancel: "Cancel", confirm: "Confirm", doneTitle: "Order placed", doneTextSplit: (id) => `Order number ${id}. In-stock and made-to-order pieces will be processed separately. A manager will call you within 15 minutes.`, doneText: (id) => `Order number ${id}. A manager will call you within 15 minutes.`,
      toOrders: "Go to my orders", demoNote: "Demo: the order is saved in this browser only.",
      hello: (n) => `Hello, ${n}!`, accSub: "Orders, bonuses and personal details in one place",
      overview: "Overview", orders: "Orders", bonus: "Bonuses", addresses: "Addresses", profile: "Profile", logout: "Sign out",
      activeOrders: "Active orders", activeOrdersSub: "being prepared or on the way", bonusPts: "Bonus points", bonusPtsSub: "1 point = 1 UZS",
      favCount: "Favorites", favCountSub: "saved pieces", recentOrders: "Recent orders", allOrders: "All orders",
      tabActive: "Active", tabHistory: "History", order: "Order", pieces: (n) => `${n} items`,
      st_pay: "Awaiting payment", st_new: "Received", st_prep: "Preparing", st_ready: "Ready at the head office", st_way: "On the way", st_done: "Collected", st_cancel: "Cancelled",
      steps: ["Received", "Preparing", "Ready", "Collected"],
      repeat: "Order again", orderItems: "Items", noOrders: "No active orders. Take a look at new arrivals.",
      favEmpty: "Your favorites list is empty. Tap the heart on a product card.",
      level: "Level", lvlSilver: "Silver", lvlGold: "Gold", toNext: (n) => `${n} points to Gold level`,
      bonusHint: "Get 1% back in points on every purchase. Points can cover up to 30% of your next order.",
      bonusHistory: "Points history", earnFor: (id) => `For order ${id}`, spentOn: (id) => `Spent on order ${id}`, birthday: "Birthday gift",
      addAddress: "Add address", addrTitle: "Label", addrTitlePh: "Home, work...", save: "Save", saved: "Saved", mainAddr: "Main",
      firstName: "First name", lastName: "Last name", email: "Email", bday: "Date of birth", lang: "Language", notify: "Notifications",
      notifySms: "SMS about order status", notifyTg: "New collections on Telegram", saveProfile: "Save changes",
      logoutDemo: "Sign out is disabled in demo mode",
    },
  };

  /* ---------- Товары (пример, позже — из 1С) ---------- */
  // model: p1 кольцо, p2 серьги, p3 цепь с подвеской, p4 браслет. Один дизайн в разных металлах — отдельные артикулы.
  const MODELS = {
    p1: { cat: "rings", img: "gold-ring.webp", sizes: [16, 16.5, 17, 17.5, 18, 18.5, 19] },
    p2: { cat: "earrings", img: "gold-earrings.webp" },
    p3: { cat: "chains", img: "gold-necklace.webp", sizes: [40, 45, 50], unit: "cm" },
    p4: { cat: "bracelets", img: "gold-bracelet.webp", sizes: [16, 17, 18, 19], unit: "cm" },
  };
  const P = (id, key, metal, w, price, extra = {}) => ({ id, key, metal, probe: metal === "silver" ? 925 : 585, w, price, tabs: [], ...MODELS[key], ...extra });
  const PRODUCTS = [
    P(1, "p1", "yellow", 6.2, 8450000, { tabs: ["new", "popular"], pop: 98 }),
    P(2, "p2", "yellow", 5.4, 7990000, { tabs: ["new", "sale"], old: 8890000, pop: 91 }),
    P(3, "p3", "yellow", 2.1, 5480000, { tabs: ["new", "popular"], pop: 88 }),
    P(4, "p4", "yellow", 3.6, 6230000, { tabs: ["new"], pop: 70 }),
    P(5, "p1", "white", 6.0, 8690000, { tabs: ["popular"], pop: 84 }),
    P(6, "p1", "rose", 6.1, 8450000, { tabs: ["new"], pop: 66 }),
    P(7, "p2", "white", 5.5, 8190000, { tabs: ["popular"], pop: 80 }),
    P(8, "p2", "rose", 5.3, 7590000, { tabs: ["sale"], old: 8450000, pop: 62 }),
    P(9, "p3", "rose", 2.1, 5290000, { tabs: ["sale"], old: 5880000, pop: 58 }),
    P(10, "p4", "white", 3.7, 6490000, { pop: 55 }),
  ];
  PRODUCTS.forEach((p) => { p.sku = `SZ-${({ rings: "R", earrings: "E", chains: "N", bracelets: "B" })[p.cat]}${String(p.id).padStart(4, "0")}`; });
  const CATS = ["rings", "earrings", "bracelets", "chains", "pendants"];
  const METALS = ["yellow", "white", "rose"]; // серебра в ассортименте нет (решение 29.11.2026)

  /* ---------- Каталог из 1С: data/catalog.js (window.SZ_CATALOG) собирает zargar/api-sync ---------- */
  // Если файла нет — остаются демо-товары выше. id товара из 1С — GUID (строка).
  // Товары «только для VIP» приходят отдельно (/api/vip/catalog.js) и только вошедшему VIP-клиенту.
  const VIP_ITEMS = (window.SZ_VIP?.products || []).map((c) => ({ ...c, vip: true }));
  const CATALOG = window.SZ_CATALOG && Array.isArray(window.SZ_CATALOG.products) ? { ...window.SZ_CATALOG, products: [...VIP_ITEMS, ...window.SZ_CATALOG.products] } : null;
  if (CATALOG) {
    const RING_SIZES = Array.from({ length: 15 }, (_, i) => 15 + i / 2);
    // Фотографии из SOFIZAR Motion для этих изделий из красного золота.
    const motionPhotos = new Set([
      "627f44cc-ab47-11f1-ab74-000c299c890a",
      "c05a0caf-b17e-11f1-ab74-000c299c890a",
      "ee3523f8-b58a-11f1-ab74-000c299c890a",
      "ab8b1ae9-c603-11f1-ab74-000c299c890a",
    ]);
    const skipped = [];
    // настройки из админки (assets: /api/catalog/overrides.js): скрыть товар, закрепить выше, метка «новинка»/«хит»
    const OV = window.SZ_OVERRIDES || {}, hiddenIds = new Set((OV.hidden || []).map(String)), pinnedIds = new Set((OV.pinned || []).map(String)), badgeOf = OV.badges || {};
    const real = CATALOG.products.filter((c) => !hiddenIds.has(String(c.id))).filter((c) => (CATS.includes(c.cat) && METALS.includes(c.metal)) || (skipped.push(c), false)).map((c, i) => {
      // Older catalog snapshots grouped pendants with chains.
      const cat = c.cat === "chains" && /^(подвеск|кулон)/i.test(c.product_type || c.name || "") ? "pendants" : c.cat;
      const key = "x" + i;
      // в 1С наименование = вид изделия («Кольцо»), поэтому добавляем артикул, чтобы карточки различались
      const title = c.name === c.product_type ? `${c.name} ${c.article}` : c.name;
      for (const lang of Object.keys(T)) { T[lang][key] = title; T[lang]["d_" + key] = ""; }
      // API v2: у размера несколько изделий разного веса, у каждого своя цена: v = [[вес, остаток, цена], …]
      const variants = (list) => (list || []).map(([w, stock, price]) => ({ w, stock, price }));
      const sizeInfo = {};
      (c.sizes || []).forEach((s) => { sizeInfo[Number(s.value)] = { size_id: s.size_id || "", stock: s.stock, v: variants(s.v) }; });
      const known = Object.keys(sizeInfo).map(Number).sort((a, b) => a - b);
      // размерный ряд из 1С (range: [от, до], шаг 0,5) — размеры под заказ; в наличии — из sizeInfo
      const [rMin, rMax] = Array.isArray(c.range) ? c.range.map(Number) : [];
      const ranged = rMin > 0 && rMax >= rMin && rMax - rMin <= 30 ? Array.from({ length: Math.floor((rMax - rMin) * 2 + 1e-9) + 1 }, (_, i) => Math.round((rMin + i / 2) * 100) / 100) : [];
      const allSizes = [...new Set([...known, ...ranged])].sort((a, b) => a - b);
      // Другие фотографии и изменения путей продолжают приходить из каталога 1С.
      const motionPhoto = c.metal === "rose" && motionPhotos.has(c.id) && c.image === `data/img/${c.id}.jpg`;
      const img = motionPhoto ? `sofizar/motion-products/${c.id}.webp` : c.image ? "../../" + c.image : "sofizar/monogram.webp";
      return {
        id: c.id, key, name: c.name, cat, metal: c.metal, probe: c.probe, w: c.w,
        price: c.price, priceMax: c.priceMax ?? c.price, preorderPrice: c.preorderPrice ?? c.price, priority: c.priority || 0,
        unit: cat === "chains" || cat === "bracelets" ? "cm" : undefined,
        // размеры из 1С (в наличии и под заказ); кольцу без размеров в 1С — стандартная сетка 15–22,
        // такой размер уходит в заказ комментарием (sizeFromComment), т.к. size_id в 1С нет
        sizes: allSizes.length ? allSizes : c.cat === "rings" ? RING_SIZES : undefined,
        sizeFromComment: !allSizes.length && c.cat === "rings",
        sizeInfo: allSizes.length ? sizeInfo : null,
        noSizeVariants: c.v ? variants(c.v) : null,
        stock: c.stock, inStock: c.inStock, preorder: !c.inStock, sku: c.article, setId: c.set_id,
        img, noPhoto: !c.image, vip: !!c.vip,
        tabs: [...new Set([c.isNew && "new", c.isBestseller && "popular", badgeOf[c.id]].filter(Boolean))],
        // закреплённые в админке — первыми, за ними товары только для VIP; дальше priority из 1С (больше — выше), хиты, наличие, фото
        pop: (pinnedIds.has(String(c.id)) ? 1e12 : 0) + (c.vip ? 1e10 : 0) + (c.priority || 0) * 1000 + (c.isBestseller || badgeOf[c.id] === "popular" ? 100 : 0) + (c.inStock ? 20 : 0) + (c.image ? 10 : 0),
      };
    });
    PRODUCTS.splice(0, PRODUCTS.length, ...real);
    if (skipped.length) console.warn(`SOFIZAR: ${skipped.length} товаров из 1С не показаны — неизвестная категория или металл`, skipped.map((c) => `${c.article}: ${c.product_type} / ${c.color}`));
  }
  const productsById = new Map(PRODUCTS.map((product) => [String(product.id), product]));
  const byId = (id) => productsById.get(String(id));

  /* ---------- Регионы Узбекистана (ISO 3166-2) ---------- */
  const REGIONS = {
    TK: { uz: "Toshkent shahri", ru: "Город Ташкент", en: "Tashkent city" },
    AN: { uz: "Andijon viloyati", ru: "Андижанская область", en: "Andijan region" },
    BU: { uz: "Buxoro viloyati", ru: "Бухарская область", en: "Bukhara region" },
    JI: { uz: "Jizzax viloyati", ru: "Джизакская область", en: "Jizzakh region" },
    QA: { uz: "Qashqadaryo viloyati", ru: "Кашкадарьинская область", en: "Kashkadarya region" },
    NW: { uz: "Navoiy viloyati", ru: "Навоийская область", en: "Navoi region" },
    NG: { uz: "Namangan viloyati", ru: "Наманганская область", en: "Namangan region" },
    QR: { uz: "Qoraqalpogʻiston Respublikasi", ru: "Республика Каракалпакстан", en: "Republic of Karakalpakstan" },
    SA: { uz: "Samarqand viloyati", ru: "Самаркандская область", en: "Samarkand region" },
    SI: { uz: "Sirdaryo viloyati", ru: "Сырдарьинская область", en: "Syrdarya region" },
    SU: { uz: "Surxondaryo viloyati", ru: "Сурхандарьинская область", en: "Surkhandarya region" },
    TO: { uz: "Toshkent viloyati", ru: "Ташкентская область", en: "Tashkent region" },
    FA: { uz: "Fargʻona viloyati", ru: "Ферганская область", en: "Fergana region" },
    XO: { uz: "Xorazm viloyati", ru: "Хорезмская область", en: "Khorezm region" },
  };
  const isRegion = (code) => typeof code === "string" && Object.hasOwn(REGIONS, code);

  /* ---------- Хранилище ---------- */
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const state = {
    lang: store.get("sz-lang", "uz"),
    region: store.get("sz-region", ""),
    favs: new Set(store.get("sz-favs", [2, 3])),
    cart: store.get("sz-cart2", [{ id: 1, size: 17, qty: 1 }, { id: 2, qty: 1 }]),
  };
  if (CATALOG) { // корзина и избранное могли остаться от демо или от товаров, которых больше нет
    state.cart = state.cart.filter((line) => byId(line.id));
    state.favs = new Set([...state.favs].filter((id) => byId(id)));
  }
  state.addedProducts = new Set([...store.get("sz-added-products", []), ...state.cart.map((line) => line.id)]);
  if (!T[state.lang]) state.lang = "uz";

  const t = (k, ...a) => { const v = T[state.lang][k]; return typeof v === "function" ? v(...a) : v; };
  const searchKey = (text) => text.toLowerCase().replace(/['‘’ʻʼ\u0060]/g, "'");
  const priceFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
  const money = (n) => priceFormat.format(Math.round(n)).replace(/\s/g, " ") + " " + t("sum");
  // вес: до двух знаков (вес изделий в 1С — 3,44 г), но не меньше одного: 2,4 г, 3,0 г
  const grams = (n) => n.toFixed(2).replace(/(\.\d)0$/, "$1").replace(".", state.lang === "en" ? "." : ",") + (state.lang === "ru" ? " г" : " g");
  const sizeLabel = (p, s) => (p.unit ? `${s} ${state.lang === "ru" ? "см" : "cm"}` : String(s).replace(".", state.lang === "en" ? "." : ","));
  const spec = (p) => `${t("m_" + p.metal)} ${p.probe}, ${grams(p.w)}`;
  const catName = (c) => t("c_" + c);
  const date = (iso) => { const d = new Date(iso); return state.lang === "en" ? `${t("months")[d.getMonth()]} ${d.getDate()}` : `${d.getDate()} ${t("months")[d.getMonth()]}`; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Ссылки между страницами ----------
     Маршрут — короткое имя: home, new, cart, orders, catalog, catalog-rings, product-5, about, delivery...
     На сайте это обычные страницы (catalog.html#rings, product.html#5), в превью — #имя в одном файле. */
  const HOME_ANCHORS = ["new", "categories", "collections", "benefits", "factory", "footer"];
  const ACCOUNT_TABS = ["account", "orders", "favorites", "bonus", "addresses", "profile"];
  const INFO = ["info", "delivery", "payment", "warranty", "stores", "faq", "offer", "privacy"];
  const page = document.body.dataset.page;
  const pageOf = (r) => r === "cart" ? "cart" : ACCOUNT_TABS.includes(r) ? "account" : r.startsWith("catalog") ? "catalog"
    : r.startsWith("product-") ? "product" : r === "about" ? "about" : INFO.includes(r) ? "info" : "home";
  function href(r) {
    if (SPA) return "#" + r;
    switch (pageOf(r)) {
      case "cart": return "cart.html";
      case "account": return r === "account" ? "account.html" : "account.html#" + r;
      case "catalog": return r === "catalog" ? "catalog.html" : "catalog.html#" + r.slice(8);
      case "product": return "product.html#" + r.slice(8);
      case "about": return "about.html";
      case "info": return r === "info" ? "info.html" : "info.html#" + r;
      default: return r === "home" ? "index.html" : page === "home" ? "#" + r : "index.html#" + r;
    }
  }
  function currentRoute() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (SPA) return h || "home";
    if (page === "catalog") return h ? "catalog-" + h : "catalog";
    if (page === "product") return "product-" + (h || "1");
    if (page === "account") return h || "account";
    if (page === "info") return h || "info";
    return h || page;
  }
  const sectionFades = new WeakMap();
  function fadeSection(element, duration = 420, blur = 0) {
    if (!element?.animate) return;
    sectionFades.get(element)?.cancel();
    if (duration <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = [{ opacity: 0 }, { opacity: 1 }];
    if (blur > 0) {
      frames[0].filter = `blur(${blur}px)`;
      frames[1].filter = "blur(0px)";
    }
    sectionFades.set(element, element.animate(
      frames,
      { duration, easing: "ease-out" }
    ));
  }

  function mountPageArrival() {
    if (document.documentElement.hasAttribute("data-page-repeat") ||
        !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const blocks = [
      ".section-head > *", "#cats > .cat", ".products > .product", ".more-row",
      ".season", ".season-navigation", ".benefits > .benefit", ".world-heading > *", ".factory",
      ".gallery > *", ".pd-info > :not(.pd-head, .pd-tabs)", ".pd-tabs > .acc",
      ".cart-main > .panel", ".cart-side > .summary", ".recs > h2", "#cartEmpty > .panel",
      ".acc-nav", ".acc-pane > :not(:has(.products))", ".acc-pane > .panel > .panel-title",
      ".info-nav", ".info-sec", ".about-lead > *", ".about-section-head > *", ".about-timeline > li", ".about-history-outro", ".about-chapter > *", ".about-documents > *", ".cta-band",
    ].join(", ");
    const observedPages = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      visible.sort((a, b) => {
        const vertical = a.boundingClientRect.top - b.boundingClientRect.top;
        return Math.abs(vertical) > 12 ? vertical : a.boundingClientRect.left - b.boundingClientRect.left;
      });
      visible.forEach(({ target }, index) => {
        observer.unobserve(target);
        target.style.setProperty("--arrival-delay", `${Math.min(index, 6) * 55}ms`);
        target.dataset.arrival = "visible";
      });
    }, { threshold: .08 });

    function watch(node) {
      if (!node.getClientRects().length) return;
      node.dataset.arrival = "pending";
      observer.observe(node);
    }

    function watchPage() {
      const main = $("main[data-page]:not([hidden])");
      if (!main || observedPages.has(main)) return;
      observedPages.add(main);
      $$(blocks, main).forEach(watch);
    }

    document.addEventListener("focusin", (event) => {
      const node = event.target.closest("[data-arrival]");
      if (!node) return;
      observer.unobserve(node);
      delete node.dataset.arrival;
    });
    $$(".footer > .wrap").forEach(watch);
    watchPage();
    if (SPA) onRoute(watchPage);
  }

  const routeFns = [];
  function onRoute(fn) { routeFns.push(fn); }
  function runRoute() { const r = currentRoute(); routeFns.forEach((fn) => fn(r)); markNav(r); }
  function markNav(r) {
    const pg = pageOf(r);
    $$(".actions .action").forEach((a) => a.classList.toggle("is-current", a.dataset.nav === (pg === "account" ? (r === "favorites" ? "favorites" : "account") : pg)));
    $$("[data-route]").forEach((a) => a.classList.toggle("is-current", a.dataset.route === r || (a.dataset.route === "catalog" && r === "catalog")));
  }
  const extend = (dict) => Object.keys(dict).forEach((l) => Object.assign(T[l], dict[l]));

  /* ---------- Шапка и подвал ---------- */
  function chromeTop() {
    return `
    <div class="topbar"><div class="wrap">
      <label class="region-control">
        <svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>
        <select id="regionSelect"></select>
      </label>
      <nav aria-label="Info">
        <a href="${href("stores")}" data-i18n="stores"></a><a href="${href("delivery")}" data-i18n="delivery"></a>
        <a href="${href("payment")}" data-i18n="payment"></a>
        <a href="${href("about")}" data-i18n="about"></a><a href="${href("faq")}" data-i18n="faq"></a>
      </nav>
      <div class="topbar-end">
        <a class="phone" href="tel:${CONTACTS.information.tel}" aria-label="${esc(t("informationPhone"))}"><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg><span>${CONTACTS.information.display}</span></a>
        <div class="lang" role="group" aria-label="Til / Язык / Language">
          <button data-lang="uz">UZ</button><button data-lang="ru">RU</button><button data-lang="en">EN</button>
        </div>
      </div>
    </div></div>
    <header class="header" id="header">
      <div class="wrap header-row">
        <a class="logo" href="${href("home")}" aria-label="SOFIZAR"><img src="assets/img/sofizar/wordmark.webp" alt=""></a>
        <label class="search">
          <svg class="ico"><use href="#i-search"/></svg><span class="sr" data-i18n="searchLabel"></span>
          <input id="search" type="search" data-i18n-ph="searchPh" autocomplete="off"><span class="kbd">Ctrl K</span>
        </label>
        <nav class="actions">
          <a class="action" data-nav="account" href="${href("account")}"><svg class="ico" aria-hidden="true"><use href="#i-user"/></svg><span class="action-tooltip" data-i18n="account" aria-hidden="true"></span></a>
          <a class="action" data-nav="favorites" href="${href("favorites")}"><svg class="ico" aria-hidden="true"><use href="#i-heart"/></svg><span class="action-tooltip" data-i18n="favs" aria-hidden="true"></span><span class="count" data-badge="favs" hidden></span></a>
          <a class="action" data-nav="cart" href="${href("cart")}"><svg class="ico" aria-hidden="true"><use href="#i-bag"/></svg><span class="action-tooltip" data-i18n="cart" aria-hidden="true"></span><span class="count" data-badge="cart" hidden></span></a>
        </nav>
      </div>
      <nav class="catnav" aria-label="Catalog"><div class="wrap">
        <a class="catalog-btn" data-route="catalog" href="${href("catalog")}"><svg class="ico"><use href="#i-menu"/></svg><span data-i18n="catalog"></span></a>
        ${CATS.map((c) => `<a data-route="catalog-${c}" href="${href("catalog-" + c)}" data-i18n="c_${c}"></a>`).join("")}
        <a data-route="catalog-new" href="${href("catalog-new")}" data-i18n="newShort"></a>
        <a data-route="about" href="${href("about")}" data-i18n="aboutNav"></a>
        <a class="sale" data-route="catalog-sale" href="${href("catalog-sale")}" data-i18n="sales"></a>
      </div></nav>
    </header>`;
  }
  /* ---------- Проверка подлинности: форма в подвале и в окне, ответ — в окне ---------- */
  const auForm = (id, extra = "") => `
        <form class="au-form" data-au-form novalidate>
          <div class="field"><label for="au-${id}-article" data-i18n="auArticle"></label><input id="au-${id}-article" name="article" maxlength="50" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next" placeholder="18200-1816" aria-describedby="au-${id}-error"></div>
          <div class="field"><label for="au-${id}-series" data-i18n="auSeries"></label><input id="au-${id}-series" name="series" maxlength="50" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="3000009789682" aria-describedby="au-${id}-error"></div>
          <button class="btn au-submit" type="submit"><span data-i18n="auSubmit"></span></button>
          <p class="au-error" id="au-${id}-error" role="alert"></p>
          ${extra}
        </form>`;
  // Фото и проба — из каталога сайта по артикулу: проверка 1С их не отдаёт.
  function auProduct(article) {
    const key = String(article).toLowerCase(), shown = PRODUCTS.find((p) => String(p.sku).toLowerCase() === key);
    if (shown) return { cat: shown.cat, probe: shown.probe, img: shown.noPhoto ? "" : "assets/img/" + shown.img };
    const raw = CATALOG?.products.find((c) => String(c.article).toLowerCase() === key);
    return raw ? { cat: raw.cat, probe: raw.probe, img: raw.image || "" } : {};
  }
  const auTag = (article) => String(article).replace(/^(\d{5})(\d{4})$/, "$1-$2"); // как напечатано на бирке
  function auGold(color) { // точка рядом с цветом; «Красно белый» — две половины
    const c = String(color).toLowerCase(), tones = [];
    if (/ж[её]лт/.test(c)) tones.push("#e0b64f");
    if (/красн|роз/.test(c)) tones.push("#d79a7c");
    if (/бел/.test(c)) tones.push("#dfe1e3");
    return tones.length ? `<i class="au-dot" style="background:linear-gradient(90deg,${tones[0]} 50%,${tones[1] || tones[0]} 50%)" aria-hidden="true"></i>` : "";
  }
  function auOk(data) {
    const p = auProduct(data.article);
    const own = String(data.name || "").replace(data.article, "").replace(/\([^)]*\)/g, "").trim(); // «182001816 Кольцо (585,5)» → «Кольцо»
    const type = (state.lang === "ru" && own) || t("auTypes")[p.cat] || t("auItem");
    const color = data.color?.[state.lang] || data.color?.ru;
    const checked = data.checkedAt && !Number.isNaN(Date.parse(data.checkedAt))
      ? new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tashkent" }).format(new Date(data.checkedAt)) : "";
    const num = (n) => String(n).replace(".", state.lang === "en" ? "." : ",");
    const facts = [
      data.weight && [t("auWeight"), `${esc(num(data.weight))} <small>${state.lang === "ru" ? "г" : "g"}</small>`],
      p.probe && [t("auProbe"), esc(p.probe)],
      color && [t("auColor"), auGold(data.color.ru) + esc(color), "is-text"],
      data.size && [t("auSize"), esc(num(String(data.size).replace(/\.0+$/, "")))],
    ].filter(Boolean);
    return `<div class="au-ok">
      <figure class="au-photo"><img src="${esc(p.img || "assets/img/sofizar/monogram.webp")}" alt=""${p.img ? "" : ' class="is-mark"'}><figcaption>${esc(t("auArticle"))} ${esc(auTag(data.article))}</figcaption></figure>
      <div class="au-info">
        <p class="au-kicker"><span class="au-seal"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg></span>${esc(t("auKicker"))}</p>
        <h2 id="auResultTitle" tabindex="-1">${esc(t("auOkTitle"))}</h2>
        <p class="au-lead">${esc(t("auOkText", type, p.probe))}</p>
        <dl class="au-facts">${facts.map(([k, v, cls]) => `<div><dt>${esc(k)}</dt><dd class="${cls || ""}">${v}</dd></div>`).join("")}</dl>
        <button type="button" class="btn au-submit" data-au-other>${esc(t("auOther"))}</button>
        ${checked ? `<p class="au-checked">${esc(t("auChecked", checked))}</p>` : ""}
      </div></div>`;
  }
  function auFail(code) {
    const [title, text] = t("auErr")[code] || t("auErr").SERVICE_UNAVAILABLE;
    return `<div class="au-fail">
      <span class="au-bang" aria-hidden="true">!</span>
      <p class="au-kicker">${esc(t("auKicker"))}</p>
      <h2 id="auResultTitle" tabindex="-1">${esc(title)}</h2>
      <p class="au-lead">${esc(text)}</p>
      <div class="au-actions"><button type="button" class="btn au-submit" data-au-again="${esc(code)}">${esc(t("auAgain"))}</button><a href="${CONTACTS.socials.telegram}" target="_blank" rel="noopener noreferrer">${esc(t("auContact"))}</a></div>
      <p class="au-note">${esc(t("auNote"))} <a href="tel:${CONTACTS.information.tel}">${CONTACTS.information.display}</a></p>
    </div>`;
  }
  function mountAuthenticity() {
    const dialog = $("#tagDialog"), result = $('[data-au-view="result"]', dialog), forms = $$("[data-au-form]");
    const dialogForm = $("[data-au-form]", dialog);
    let pending = null;
    const show = (view) => {
      $$("[data-au-view]", dialog).forEach((el) => { el.hidden = el.dataset.auView !== view; });
      dialog.setAttribute("aria-labelledby", view === "form" ? "tagTitle" : "auResultTitle");
      const photo = $("[data-tag-photo]", dialog);
      if (view === "form" && !photo.hasAttribute("src")) photo.src = "assets/img/sofizar/jewelry-tag-guide.webp";
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    };
    const fill = (article, series) => forms.forEach((form) => { form.elements.article.value = article; form.elements.series.value = series; clear(form); });
    const clear = (form) => { $(".au-error", form).textContent = ""; $$("input", form).forEach((input) => input.removeAttribute("aria-invalid")); };
    const busy = (on) => forms.forEach((form) => {
      const button = $(".au-submit", form);
      form.setAttribute("aria-busy", on); button.disabled = on; $$("input", form).forEach((input) => { input.readOnly = on; });
      $("span", button).textContent = t(on ? "auBusy" : "auSubmit");
    });
    async function submit(event) {
      event.preventDefault();
      const form = event.currentTarget;
      if (pending) return;
      clear(form);
      const article = form.elements.article.value.trim(), series = form.elements.series.value.trim();
      const empty = [!article && form.elements.article, !series && form.elements.series].filter(Boolean);
      if (empty.length) {
        empty.forEach((input) => input.setAttribute("aria-invalid", "true"));
        $(".au-error", form).textContent = t("auEmpty"); empty[0].focus();
        return;
      }
      const request = pending = new AbortController();
      const timer = setTimeout(() => request.abort("timeout"), 20000);
      let data = null, code = "SERVICE_UNAVAILABLE";
      busy(true);
      try {
        const response = await fetch("/api/authenticity", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json", "X-SZ-Request": "1" }, body: JSON.stringify({ article, series }), signal: request.signal });
        const body = await response.json();
        if (response.ok && body.authentic === true) data = body; else code = body.error?.code || code;
      } catch { /* Нет связи — тот же экран «не удалось проверить». */ }
      clearTimeout(timer); pending = null; busy(false);
      if (request.signal.reason === "closed") return; // окно закрыли, не дождавшись ответа
      if (code === "INVALID_PARAMETER") { $(".au-error", form).textContent = t("auEmpty"); form.elements.article.focus(); return; }
      fill(article, series);
      result.innerHTML = data ? auOk(data) : auFail(code);
      show("result"); $("#auResultTitle").focus();
    }
    forms.forEach((form) => {
      form.addEventListener("submit", submit);
      form.addEventListener("input", () => clear(form));
    });
    $("#tagOpen").addEventListener("click", () => {
      const band = $("#authenticity [data-au-form]");
      fill(band.elements.article.value, band.elements.series.value);
      show("form"); dialogForm.elements.article.focus({ preventScroll: true });
    });
    result.addEventListener("click", (event) => {
      const again = event.target.closest("[data-au-again]"), other = event.target.closest("[data-au-other]");
      if (!again && !other) return;
      if (other) fill("", "");
      show("form");
      const input = dialogForm.elements[again?.dataset.auAgain === "SERIES_NOT_FOUND" ? "series" : "article"];
      input.focus({ preventScroll: true }); input.select();
    });
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => pending?.abort("closed"));
  }
  function chromeBottom() {
    return `
    <footer class="footer" id="footer"><div class="wrap">
      <section class="au-band" id="authenticity" aria-labelledby="auBandTitle">
        <div class="au-band-copy">
          <p class="au-kicker"><svg class="ico" aria-hidden="true"><use href="#i-shield"/></svg><span data-i18n="auKicker"></span></p>
          <h2 id="auBandTitle" data-i18n="auBandTitle"></h2>
          <p data-i18n="auBandText"></p>
        </div>
        ${auForm("band", `<button type="button" class="au-where" id="tagOpen" aria-haspopup="dialog" data-i18n="auWhere"></button>`)}
      </section>
      <div class="footer-grid">
        <div class="footer-brand"><a class="logo" href="${href("home")}" aria-label="SOFIZAR"><img src="assets/img/sofizar/wordmark.webp" alt=""></a><p data-i18n="footerAbout"></p></div>
        <nav class="footer-col" aria-labelledby="fBuyers"><h3 id="fBuyers" data-i18n="forBuyers"></h3><ul class="footer-links">
          <li><a href="${href("stores")}"><svg class="ico" aria-hidden="true"><use href="#i-store"/></svg><span data-i18n="stores"></span></a></li>
          <li><a href="${href("delivery")}"><svg class="ico" aria-hidden="true"><use href="#i-truck"/></svg><span data-i18n="delivery"></span></a></li>
          <li><a href="${href("payment")}"><svg class="ico" aria-hidden="true"><use href="#i-card"/></svg><span data-i18n="payment"></span></a></li>
          <li><a href="${href("warranty")}"><svg class="ico" aria-hidden="true"><use href="#i-shield"/></svg><span data-i18n="warranty"></span></a></li>
          <li><a href="${href("faq")}"><svg class="ico" aria-hidden="true"><use href="#i-help"/></svg><span data-i18n="faq"></span></a></li></ul></nav>
        <nav class="footer-col" aria-labelledby="fLegal"><h3 id="fLegal" data-i18n="legalInfo"></h3><ul class="footer-links">
          <li><a href="${href("offer")}"><svg class="ico" aria-hidden="true"><use href="#i-doc"/></svg><span data-i18n="publicOffer"></span></a></li>
          <li><a href="${href("privacy")}"><svg class="ico" aria-hidden="true"><use href="#i-lock"/></svg><span data-i18n="privacyPolicy"></span></a></li>
          <li><a href="${href("about")}#documents"><svg class="ico" aria-hidden="true"><use href="#i-license"/></svg><span data-i18n="licensesDocs"></span></a></li>
          <li><a href="${href("about")}#requisites"><svg class="ico" aria-hidden="true"><use href="#i-bank"/></svg><span data-i18n="requisites"></span></a></li>
          </ul></nav>
        <div class="footer-contact"><h3 data-i18n="contact"></h3><ul>
          <li><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg><span><a class="contact-number" data-contact-phone="sales"></a><small data-i18n="salesDepartment"></small></span></li>
          <li><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg><span><a class="contact-number" data-contact-phone="information"></a><small data-i18n="informationPhone"></small></span></li>
          <li><svg class="ico" aria-hidden="true"><use href="#i-mail"/></svg><span><a href="mailto:${CONTACTS.email}">${CONTACTS.email}</a></span></li>
          <li><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><span><a data-office-map target="_blank" rel="noopener" data-i18n="officeAddress"></a><small data-i18n="mainOffice"></small></span></li>
          <li><svg class="ico" aria-hidden="true"><use href="#i-store"/></svg><span><a data-chorsu-map target="_blank" rel="noopener" data-i18n="chorsuAddress"></a><small data-i18n="chorsuName"></small></span></li>
        </ul>
        <div class="social-links">
          <a class="social-link" data-social-link="instagram" target="_blank" rel="noopener noreferrer"><svg class="ico" aria-hidden="true"><use href="#i-instagram"/></svg><span>Instagram</span></a>
          <a class="social-link" data-social-link="telegram" target="_blank" rel="noopener noreferrer"><svg class="ico" aria-hidden="true"><use href="#i-telegram"/></svg><span>Telegram</span></a>
        </div></div>
      </div>
      <div class="footer-pay">
        <h3 class="footer-pay-title" data-i18n="payMethodsTitle"></h3>
        <div class="pay-badges">
          <span class="pay-badge"><img src="assets/img/pay-uzcard.webp" alt="Uzcard" width="96" height="16" loading="lazy"></span>
          <span class="pay-badge"><img src="assets/img/pay-humo.webp" alt="Humo" width="40" height="24" loading="lazy"></span>
        </div>
        <p class="footer-secure"><svg class="ico" aria-hidden="true"><use href="#i-lock"/></svg><span data-i18n="securePay"></span></p>
      </div>
      <div class="fineprint"><span>© 2026 SOFIZAR</span></div>
    </div></footer>
    <dialog class="tag-dialog" id="tagDialog" aria-labelledby="tagTitle">
      <form method="dialog" class="tag-dismiss">
        <button class="tag-close" type="submit" autofocus><span aria-hidden="true">×</span><span class="sr" data-i18n="closeDialog"></span></button>
      </form>
      <div class="tag-layout" data-au-view="form">
        <div class="tag-copy">
          <p class="au-kicker" data-i18n="auKicker"></p>
          <h2 id="tagTitle" data-i18n="authenticity"></h2>
          <p data-i18n="authenticityHelp"></p>
          ${auForm("dialog")}
        </div>
        <img class="tag-photo" width="607" height="615" alt="" loading="lazy" data-tag-photo>
      </div>
      <div data-au-view="result" hidden></div>
    </dialog>
    <button type="button" class="back-top" id="backTop">
      <svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg>
      <span class="sr" data-i18n="backTop"></span>
    </button>
    <div class="toast" id="toast" role="status" aria-live="polite"><svg class="ico"><use href="#i-check"/></svg><span class="toast-msg"></span><a class="toast-act" hidden></a></div>`;
  }

  /* ---------- Общие действия ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const listeners = [];
  const emit = () => listeners.forEach((fn) => fn());

  function cartCount(productId) {
    return state.cart.reduce((total, line) => total + (productId == null || line.id === productId ? line.qty : 0), 0);
  }
  function saveCart() {
    store.set("sz-cart2", state.cart);
    store.set("sz-added-products", [...state.addedProducts]);
    syncBadges("cart");
    emit();
  }
  // размер по умолчанию — средний из размеров в наличии (если таких нет — из всех)
  const defaultSize = (product) => {
    if (!product.sizes) return undefined;
    const inStock = product.sizeInfo ? product.sizes.filter((s) => product.sizeInfo[s]?.stock > 0) : [];
    const list = inStock.length ? inStock : product.sizes;
    return list[Math.floor(list.length / 2)];
  };
  const sameWeight = (a, b) => (a ?? null) === (b ?? null);
  const inCartQty = (id, size, weight) => state.cart
    .filter((l) => l.id === id && l.size === size && l.type !== "preorder" && sameWeight(l.weight, weight)).reduce((n, l) => n + l.qty, 0);
  const variantsOf = (p, size) => (p.sizes ? p.sizeInfo?.[size]?.v : p.noSizeVariants) || [];

  // Что именно покупатель получит при выборе размера (и веса):
  // из наличия — конкретное изделие (вес и готовая цена из 1С), иначе — предзаказ по цене «за грамм × средний вес».
  // forAdd: учесть уже лежащее в корзине, чтобы не продать больше, чем есть.
  function offer(p, size, weight, forAdd = false) {
    if (!p.sizeInfo && !p.noSizeVariants) {
      return { type: p.preorder ? "preorder" : "stock", weight: null, price: p.preorder ? p.preorderPrice ?? p.price : p.price, sizeId: "" };
    }
    const free = (v) => v.stock - (forAdd ? inCartQty(p.id, size ?? null, v.w) : 0);
    const avail = variantsOf(p, size).filter((v) => free(v) > 0);
    const pick = avail.find((v) => sameWeight(v.w, weight)) || avail[0];
    const sizeId = p.sizes ? p.sizeInfo?.[size]?.size_id || "" : "";
    if (pick) return { type: "stock", weight: pick.w, price: pick.price, sizeId, left: free(pick), variants: avail };
    return { type: "preorder", weight: null, price: p.preorderPrice ?? p.price, sizeId };
  }
  // цена строки корзины: изделие из наличия — его цена, предзаказ — цена предзаказа
  function lineOffer(line) {
    const p = byId(line.id);
    if (line.type === "preorder") return { type: "preorder", weight: null, price: p.preorderPrice ?? p.price, sizeId: p.sizes ? p.sizeInfo?.[line.size]?.size_id || "" : "" };
    const v = variantsOf(p, line.size).find((x) => sameWeight(x.w, line.weight));
    if (!p.sizeInfo && !p.noSizeVariants) return offer(p, line.size);
    return v ? { type: "stock", weight: v.w, price: v.price, sizeId: p.sizes ? p.sizeInfo[line.size].size_id : "", left: v.stock, gone: v.stock < line.qty }
      : { type: "stock", weight: line.weight, price: p.price, sizeId: "", left: 0, gone: true };
  }

  function addToCart(id, size, weight) {
    const p = byId(id); if (!p) return;
    const s = size ?? defaultSize(p);
    const o = offer(p, s, weight, true);
    const line = state.cart.find((l) => l.id === p.id && l.size === s && (l.type || "stock") === o.type && sameWeight(l.weight, o.weight));
    line ? line.qty++ : state.cart.push({ id: p.id, size: s, weight: o.weight, type: o.type, qty: 1 });
    state.addedProducts.add(p.id);
    saveCart(); toast(t(o.type === "preorder" ? "preorderAdded" : "addCart"), { label: t("goCart"), href: href("cart") });
  }
  function removeOneFromCart(id, selectedSize) {
    const product = byId(id); if (!product) return;
    const size = selectedSize ?? defaultSize(product);
    let index = state.cart.findIndex((line) => line.id === product.id && line.size === size);
    if (index < 0) index = state.cart.findLastIndex((line) => line.id === product.id);
    if (index < 0) return;

    const line = state.cart[index];
    if (line.qty > 1) line.qty--;
    else state.cart.splice(index, 1);
    saveCart();
  }
  function toggleFav(id) {
    const p = byId(id); if (!p) return false;
    const on = !state.favs.has(p.id); on ? state.favs.add(p.id) : state.favs.delete(p.id);
    store.set("sz-favs", [...state.favs]); syncBadges("favs"); emit(); toast(t(on ? "addFav" : "delFav"));
    return on;
  }
  function syncBadges(bumpBadge) {
    const set = (el, n) => {
      el.textContent = n;
      el.hidden = n === 0;
      if (el.dataset.badge === bumpBadge) {
        const icon = $(".ico", el.parentElement);
        el.classList.remove("bump");
        icon.classList.remove("bump");
        const target = n > 0 ? el : icon;
        void target.getBoundingClientRect();
        target.classList.add("bump");
      }
    };
    $$('[data-badge="favs"]').forEach((el) => set(el, state.favs.size));
    $$('[data-badge="cart"]').forEach((el) => set(el, cartCount()));
  }

  let tt;
  function toast(msg, action) {
    const el = $("#toast"); if (!el) return;
    $(".toast-msg", el).textContent = msg;
    const a = $(".toast-act", el);
    a.hidden = !action; if (action) { a.textContent = action.label; action.href ? (a.href = action.href, a.onclick = null) : (a.removeAttribute("href"), a.onclick = (e) => { e.preventDefault(); action.fn(); el.classList.remove("is-on"); }); a.setAttribute("role", "button"); a.tabIndex = 0; }
    el.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("is-on"), action ? 4000 : 1800);
  }

  // Карточка товара — общая для главной, корзины (рекомендации) и избранного
  function productCard(p, opts = {}) {
    const quantity = cartCount(p.id);
    const added = state.addedProducts.has(p.id);
    return `
    <article class="product" data-product-id="${esc(p.id)}">
      <div class="p-img">
        <a class="p-link metal-${p.metal}" href="${href("product-" + p.id)}" tabindex="-1" aria-hidden="true"><span class="media-slot"><img src="assets/img/${p.img}" alt="" loading="lazy" decoding="async"></span></a>
        ${p.preorder ? `<span class="tag out">${t("preorder")}</span>` : p.old ? `<span class="tag sale">−${Math.round((1 - p.price / p.old) * 100)}%</span>` : opts.noTag ? "" : `<span class="tag">${t("tagNew")}</span>`}
        ${p.vip ? '<span class="tag vip">VIP</span>' : ""}
        <button class="fav" data-fav="${p.id}" aria-pressed="${state.favs.has(p.id)}" aria-label="${esc(t("favs"))}: ${esc(t(p.key))}"><svg class="ico"><use href="#i-heart"/></svg></button>
      </div>
      <div class="p-info">
        <a class="p-name" href="${href("product-" + p.id)}">${esc(t(p.key))}</a>
        <span class="p-meta">${spec(p)}</span>
        <div class="p-row">
          <span class="p-price">${p.old ? `<s>${money(p.old)}</s>` : ""}${p.priceMax > p.price ? t("priceFrom", money(p.price)) : money(p.price)}</span>
          <div class="p-cart-actions">
            ${quantity ? `<button type="button" class="bag-minus" data-remove-one="${p.id}" aria-label="${esc(t("removeOne"))}: ${esc(t(p.key))}">−</button>` : ""}
            <button type="button" class="bag${added ? " added" : ""}" data-add="${p.id}" aria-label="${esc(p.preorder ? t("preorder") : t("cart"))}: ${esc(t(p.key))}${quantity ? " ×" + quantity : ""}">
              <svg class="ico" aria-hidden="true"><use href="#i-bag"/></svg>${quantity ? '<span class="product-cart-count" aria-hidden="true">' + quantity + '</span>' : ""}
            </button>
          </div>
        </div>
      </div>
    </article>`;
  }
  const productViews = new WeakMap();
  function renderProductCards(container, products, options = {}) {
    const previous = productViews.get(container) || new Map();
    const next = new Map();
    const template = document.createElement("template");
    let cursor = container.firstElementChild;
    for (const product of products) {
      const id = String(product.id);
      const html = productCard(product, typeof options === "function" ? options(product) : options);
      let view = previous.get(id);
      if (!view || view.html !== html || view.node.parentElement !== container) {
        template.innerHTML = html.trim();
        view = { html, node: template.content.firstElementChild };
      }
      if (view.node !== cursor) container.insertBefore(view.node, cursor);
      cursor = view.node.nextElementSibling;
      next.set(id, view);
    }
    while (cursor) {
      const obsolete = cursor;
      cursor = cursor.nextElementSibling;
      obsolete.remove();
    }
    productViews.set(container, next);
  }
  // Делегирование кликов по сердечку и корзине на любой странице
  document.addEventListener("click", (e) => {
    const fav = e.target.closest("[data-fav]");
    if (fav) {
      const restoreFocus = document.activeElement === fav;
      const on = toggleFav(fav.dataset.fav);
      $$(`[data-fav="${fav.dataset.fav}"]`).forEach((button) => button.setAttribute("aria-pressed", on));
      if (restoreFocus && !fav.isConnected) $(`[data-fav="${fav.dataset.fav}"]`)?.focus({ preventScroll: true });
    }

    const cartButton = e.target.closest("[data-add], [data-remove-one]");
    if (!cartButton) return;
    const { add, removeOne } = cartButton.dataset;
    const id = add ?? removeOne;
    const page = cartButton.closest("main") ?? document;
    const restoreFocus = document.activeElement === cartButton;
    if (add) addToCart(id);
    else removeOneFromCart(id);

    if (restoreFocus) {
      const minus = removeOne && $(`[data-remove-one="${id}"]`, page);
      (minus || $(`[data-add="${id}"]`, page))?.focus({ preventScroll: true });
    }
  });

  /* ---------- Выбор региона ---------- */
  const regionSessionKey = "sz-region-ip";

  function renderRegion() {
    const select = $("#regionSelect");
    const prompt = t("chooseRegion");
    select.setAttribute("aria-label", prompt);
    const placeholder = new Option(prompt, "");
    placeholder.disabled = true;
    select.replaceChildren(placeholder, ...Object.entries(REGIONS).map(
      ([code, names]) => new Option(names[state.lang], code)
    ));
    select.value = isRegion(state.region) ? state.region : "";
  }

  async function detectRegion() {
    if (isRegion(state.region)) return;
    try {
      const cached = sessionStorage.getItem(regionSessionKey);
      if (cached !== null) {
        if (isRegion(cached)) {
          state.region = cached;
          renderRegion();
        }
        return;
      }
    } catch {
      // Storage may be unavailable in private or restricted contexts.
    }

    const select = $("#regionSelect");
    select.dataset.regionPending = "";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    let detected = "";
    try {
      const response = await fetch("https://ipwho.is/?fields=success,country_code,region_code", {
        credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal,
      });
      if (response.ok) {
        const data = await response.json();
        const code = String(data.region_code ?? "").trim().toUpperCase().replace(/^UZ-/, "");
        if (data.success && data.country_code === "UZ" && isRegion(code)) detected = code;
      }
    } catch {
      // The selector remains available when the IP lookup fails.
    } finally {
      clearTimeout(timeout);
      delete select.dataset.regionPending;
    }

    try { sessionStorage.setItem(regionSessionKey, detected); } catch {}
    const manual = store.get("sz-region", "");
    if (isRegion(manual) || (!isRegion(state.region) && detected)) {
      state.region = isRegion(manual) ? manual : detected;
      renderRegion();
    }
  }

  /* ---------- Язык ---------- */
  function applyLang() {
    $("[data-tag-photo]").alt = t("authenticityPhoto");
    document.documentElement.lang = state.lang;
    $(".topbar .phone")?.setAttribute("aria-label", t("informationPhone") + ": " + CONTACTS.information.display);
    renderRegion();
    $$("[data-i18n]").forEach((el) => { const v = T[state.lang][el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$(".actions .action").forEach((link) => {
      link.setAttribute("aria-label", $(".action-tooltip", link).textContent);
    });
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === state.lang));
    emit();
  }

  /* ---------- Маршрутизация в превью (все страницы в одном файле) ---------- */
  function route() {
    const r = currentRoute(), pg = pageOf(r);
    $$("main[data-page]").forEach((m) => (m.hidden = m.dataset.page !== pg));
    document.body.dataset.page = pg;
    window.dispatchEvent(new CustomEvent("sz:route", { detail: r }));
    runRoute();
    const target = (pg === "home" || pg === "info") && r !== "home" && r !== "info" && document.getElementById(r);
    if (target) target.scrollIntoView(); else scrollTo(0, 0);
  }

  /* ---------- Подвижное выделение в переключателях ---------- */
  const selectionGroups = [
    [".lang", 'button[aria-pressed="true"]'],
    [".tabs, .g-thumbs", '[aria-selected="true"]'],
    [".acc-menu, .info-nav, .catnav .wrap, .actions", ".is-current"],
    [".metal-swatches", '[aria-current="true"]'],
    [".size-chips", '[aria-checked="true"]'],
    ["#fCat", "label:has(input:checked)"],
    ["#fPricePresets", ".is-on"],
  ];

  function mountSelectionHighlights() {
    if (!window.ResizeObserver || !window.MutationObserver) return;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

    for (const [groups, activeSelector] of selectionGroups) {
      $$(groups).forEach((group) => {
        let previous;
        let frame = 0;

        function sync() {
          frame = 0;
          const active = group.querySelector(activeSelector);
          if (!active?.offsetWidth || !group.clientWidth) {
            delete group.dataset.selection;
            previous = undefined;
            return;
          }

          const x = active.offsetLeft;
          const y = active.offsetTop;
          group.style.setProperty("--selection-x", x + "px");
          group.style.setProperty("--selection-y", y + "px");
          group.style.setProperty("--selection-width", active.offsetWidth + "px");
          group.style.setProperty("--selection-height", active.offsetHeight + "px");
          group.dataset.selection = previous ? "moving" : "instant";

          // Bring a newly selected item into view within a scrolling strip.
          if (active !== previous && group.scrollWidth > group.clientWidth &&
              /auto|scroll/.test(getComputedStyle(group).overflowX)) {
            const right = x + active.offsetWidth;
            const left = group.scrollLeft;
            const padding = parseFloat(getComputedStyle(group).paddingInlineStart) || 0;
            if (x < left || right > left + group.clientWidth) {
              const target = x < left ? x - padding : right - group.clientWidth + padding;
              group.scrollTo({ left: target, behavior: previous && !reducedMotion.matches ? "smooth" : "instant" });
            }
          }

          previous = active;
        }

        function schedule() {
          if (!frame) frame = requestAnimationFrame(sync);
        }

        const sizes = new ResizeObserver(schedule);
        function observeSizes() {
          sizes.disconnect();
          sizes.observe(group);
          for (const item of group.children) sizes.observe(item);
        }

        const changes = new MutationObserver((records) => {
          if (records.some((record) => record.type === "childList" && record.target === group)) observeSizes();
          schedule();
        });
        changes.observe(group, {
          subtree: true, childList: true, attributes: true,
          attributeFilter: ["class", "aria-pressed", "aria-selected", "aria-current", "aria-checked"],
        });
        group.addEventListener("change", schedule);
        observeSizes();
        sync();
      });
    }
  }

  /* ---------- Фокус и выпадающие списки ---------- */
  function trackTabFocus() {
    const root = document.documentElement;
    const clear = () => delete root.dataset.tabFocus;
    addEventListener("keydown", (event) => {
      if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
        root.dataset.tabFocus = "";
      } else if (event.key === "Alt" || event.altKey) {
        clear();
      }
    }, true);
    addEventListener("pointerdown", clear, true);
    addEventListener("blur", clear);
  }

  function mountDropdowns() {
    const controls = new WeakMap();
    const list = document.createElement("div");
    list.id = "select-options";
    list.className = "select-options";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    if (list.showPopover) list.setAttribute("popover", "manual");
    const optionList = document.createElement("div");
    optionList.className = "select-option-list";
    list.append(optionList);
    document.body.append(list);

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let opened;
    let closing;
    let motion;
    let cursor = -1;
    let typed = "";
    let lastKey = 0;

    async function animate(element, keyframes, duration) {
      if (reducedMotion.matches || !element.animate) return true;
      const animation = element.animate(keyframes, { duration, easing: "cubic-bezier(.2,.7,.2,1)" });
      motion = animation;
      try {
        await animation.finished;
        return true;
      } catch {
        return false;
      } finally {
        if (motion === animation) motion = null;
      }
    }

    function hideList(button) {
      button.setAttribute("aria-expanded", "false");
      button.removeAttribute("aria-activedescendant");
      if (!list.hidden && list.hidePopover) list.hidePopover();
      list.hidden = true;
    }

    function finishClose() {
      if (!closing) return;
      motion?.cancel();
      const { button } = closing;
      hideList(button);
      delete button.dataset.selectWide;
      delete button.dataset.selectMotion;
      closing = null;
    }

    async function close(immediate = false) {
      if (!opened) {
        if (immediate) finishClose();
        return;
      }

      const control = opened;
      const { select, button } = control;
      const startHeight = list.getBoundingClientRect().height;
      const slot = button.parentElement;
      const startWidth = slot.getBoundingClientRect().width;
      opened = null;
      closing = control;
      motion?.cancel();
      list.inert = true;
      if (immediate) return finishClose();

      if (!list.hidden && !await animate(list, [
        { height: startHeight + "px" },
        { height: "0px" },
      ], 170)) return;
      if (closing !== control) return;
      hideList(button);

      if (select.id === "regionSelect") {
        delete button.dataset.selectWide;
        if (!await animate(slot, [
          { width: startWidth + "px" },
          { width: slot.getBoundingClientRect().width + "px" },
        ], 180)) return;
      }
      if (closing === control) finishClose();
    }

    function position() {
      const control = opened || closing;
      if (!control || list.hidden) return;
      if (!control.button.isConnected || !control.button.offsetWidth) return close(true);
      const rect = control.button.getBoundingClientRect();
      const room = document.documentElement.clientHeight - rect.bottom - 8;
      if (rect.bottom <= 0 || room < 24) return close(true);
      list.style.left = rect.left + "px";
      list.style.top = (rect.bottom - 1) + "px";
      list.style.width = rect.width + "px";
      list.style.setProperty("--select-max-height", Math.min(room, 320) + "px");
    }

    function highlight(index) {
      const items = [...optionList.children];
      cursor = index;
      items.forEach((item, i) => item.classList.toggle("is-highlighted", i === index));
      const item = items[index];
      if (!item) {
        opened.button.removeAttribute("aria-activedescendant");
        return;
      }
      opened.button.setAttribute("aria-activedescendant", item.id);
      const top = item.offsetTop;
      if (top < optionList.scrollTop) optionList.scrollTop = top;
      if (top + item.offsetHeight > optionList.scrollTop + optionList.clientHeight) {
        optionList.scrollTop = top + item.offsetHeight - optionList.clientHeight;
      }
    }

    const availableOptions = (select) => [...select.options].filter(
      (option) => !option.selected && !option.disabled && !option.hidden
    );

    function renderOptions(options) {
      optionList.replaceChildren(...options.map((option, index) => {
        const item = document.createElement("div");
        item.id = list.id + "-" + index;
        item.setAttribute("role", "option");
        item.dataset.value = option.value;
        item.textContent = option.text;
        return item;
      }));
    }

    async function open(control) {
      if (opened === control) return;
      close(true);
      const { select, button } = control;
      const options = availableOptions(select);
      if (!options.length) return;
      if (innerHeight - button.getBoundingClientRect().bottom < 125) {
        button.scrollIntoView({ block: "center", behavior: "instant" });
      }
      renderOptions(options);
      opened = control;
      cursor = -1;
      typed = "";
      button.dataset.selectMotion = "";
      if (select.id === "regionSelect") {
        const slot = button.parentElement;
        const startWidth = slot.getBoundingClientRect().width;
        button.dataset.selectWide = "";
        const wideWidth = slot.getBoundingClientRect().width;
        if (!await animate(slot, [
          { width: startWidth + "px" },
          { width: wideWidth + "px" },
        ], 190)) return;
      }
      if (opened !== control) return;

      list.classList.toggle("is-region", select.id === "regionSelect");
      list.hidden = false;
      list.inert = false;
      list.setAttribute("aria-label", button.getAttribute("aria-label"));
      button.setAttribute("aria-expanded", "true");
      if (list.showPopover) list.showPopover();
      optionList.scrollTop = 0;
      position();
      if (opened !== control) return;
      if (cursor >= 0) highlight(cursor);
      const height = list.getBoundingClientRect().height;
      animate(list, [{ height: "0px" }, { height: height + "px" }], 250);
    }

    function choose(value) {
      const { select, button } = opened;
      const previousFocus = document.activeElement === button;
      const replacement = select.hasAttribute("data-size") ? '[data-size="' + select.dataset.size + '"]' : "";
      close();
      select.value = value;
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
      if (previousFocus && !button.isConnected && replacement) {
        controls.get($(replacement))?.button.focus({ preventScroll: true });
      }
    }

    function handleKey(event, control) {
      const { key } = event;
      if (opened !== control && !["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
      if (key === "Tab") { close(); return; }
      if (key === "Escape") { event.preventDefault(); close(); return; }
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        if (cursor >= 0) choose(optionList.children[cursor].dataset.value);
        else close();
        return;
      }
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
        event.preventDefault();
        open(control);
        if (opened !== control) return;
        const last = optionList.children.length - 1;
        if (key === "Home" || (key === "ArrowDown" && cursor < 0)) highlight(0);
        else if (key === "End" || (key === "ArrowUp" && cursor < 0)) highlight(last);
        else highlight(Math.max(0, Math.min(last, cursor + (key === "ArrowDown" ? 1 : -1))));
      } else if (key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
        const now = performance.now();
        typed = (now - lastKey < 600 ? typed : "") + searchKey(key);
        lastKey = now;
        const index = [...optionList.children].findIndex((item) => searchKey(item.textContent).startsWith(typed));
        if (index >= 0) highlight(index);
      }
    }

    function enhance(select) {
      const label = select.labels?.[0];
      const labelText = label?.contains(select) ? label.querySelector(":scope > span") : label;
      const wrap = document.createElement("span");
      wrap.className = "select-control";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "select-trigger";
      button.setAttribute("role", "combobox");
      button.setAttribute("aria-controls", list.id);
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = '<span class="select-value"></span><svg class="ico" aria-hidden="true"><use href="#i-chev"/></svg>';
      select.before(wrap);
      wrap.append(button, select);
      select.hidden = true;
      const control = { select, button, labelText, valueText: button.firstElementChild };
      button.addEventListener("click", () => opened === control ? close() : open(control));
      button.addEventListener("keydown", (event) => handleKey(event, control));
      controls.set(select, control);
      return control;
    }

    function sync() {
      if (opened && !opened.button.isConnected || closing && !closing.button.isConnected) close(true);
      $$("select:not([multiple])").forEach((select) => {
        const { button, labelText, valueText } = controls.get(select) || enhance(select);
        const text = select.selectedOptions[0]?.text ?? "";
        const label = select.getAttribute("aria-label") || labelText?.textContent.trim();
        const options = availableOptions(select);
        if (valueText.textContent !== text) {
          valueText.textContent = text;
          if (opened?.select === select) {
            const highlighted = optionList.children[cursor]?.dataset.value;
            renderOptions(options);
            highlight(options.findIndex((option) => option.value === highlighted));
          }
        }
        const accessibleName = label && label !== text ? label + ": " + text : text;
        if (button.getAttribute("aria-label") !== accessibleName) button.setAttribute("aria-label", accessibleName);
        const disabled = select.matches(":disabled") || options.length === 0;
        if (button.disabled !== disabled) button.disabled = disabled;
      });
    }

    list.addEventListener("pointerdown", (event) => {
      if (event.target.closest('[role="option"]')) event.preventDefault();
    });
    list.addEventListener("click", (event) => {
      const option = event.target.closest("[data-value]");
      if (option && opened) choose(option.dataset.value);
    });
    document.addEventListener("pointerdown", (event) => {
      if (opened && !opened.button.contains(event.target) && !list.contains(event.target)) close();
    }, true);
    document.addEventListener("focusin", (event) => {
      if (opened && event.target !== opened.button) close();
    });
    let syncFrame = 0;
    let positionFrame = 0;
    const scheduleSync = () => {
      if (!syncFrame) syncFrame = requestAnimationFrame(() => { syncFrame = 0; sync(); });
    };
    const schedulePosition = () => {
      if ((opened || closing) && !positionFrame) {
        positionFrame = requestAnimationFrame(() => { positionFrame = 0; position(); });
      }
    };
    const containsSelect = (node) => node.nodeType === 1 &&
      (node.matches("select, option, optgroup") || node.querySelector("select"));
    document.addEventListener("change", (event) => {
      if (event.target.matches("select")) sync();
    });
    listeners.push(sync);
    onRoute(sync);
    addEventListener("resize", schedulePosition);
    addEventListener("scroll", (event) => { if (event.target !== optionList) schedulePosition(); }, true);
    new MutationObserver((records) => {
      const changed = records.some((record) =>
        record.target.closest?.("select") ||
        record.target.parentElement?.closest("select") ||
        record.type === "attributes" && record.target.matches("fieldset") ||
        record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(containsSelect)
      );
      if (changed) scheduleSync();
    }).observe(document.body, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["disabled", "selected", "label", "aria-label"],
    });
    sync();
  }

  /* ---------- Плейсхолдеры изображений ---------- */
  function mountMediaLoading() {
    const selector = ".media-slot > img";

    function markPending(image) {
      if (!image.complete) image.parentElement.dataset.media = "pending";
    }

    async function reveal(event) {
      const image = event.target;
      if (!image.matches?.(selector) || image.parentElement.dataset.media !== "pending") return;
      if (event.type === "load" && image.decode) {
        try { await image.decode(); } catch { /* A failed decode must release the placeholder. */ }
      }
      if (image.isConnected) image.parentElement.dataset.media = "ready";
    }

    document.addEventListener("load", reveal, true);
    document.addEventListener("error", reveal, true);
    $$(selector).forEach(markPending);
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches(selector)) markPending(node);
          $$(selector, node).forEach(markPending);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- Аккордеоны ---------- */
  function mountAccordions() {
    const transitions = new WeakMap();
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

    function reveal(details) {
      const gap = 12;
      const rect = details.getBoundingClientRect();
      const headerBottom = Math.max(0, $("#header").getBoundingClientRect().bottom);
      const clipped = rect.bottom - innerHeight + gap;
      const roomAbove = rect.top - headerBottom - gap;
      // Keep the start of long content below the sticky header.
      const offset = Math.min(clipped, roomAbove);
      if (clipped > 0 && offset > 0) {
        scrollBy({ top: offset, behavior: reducedMotion.matches ? "instant" : "smooth" });
      }
    }

    document.addEventListener("click", (event) => {
      const summary = event.target.closest("details.acc > summary");
      if (!summary || event.defaultPrevented) return;
      event.preventDefault();

      const details = summary.parentElement;
      const previous = transitions.get(details);
      const opening = !(previous?.opening ?? details.open);
      const startHeight = details.getBoundingClientRect().height;
      previous?.animation.cancel();

      if (reducedMotion.matches || !details.animate) {
        transitions.delete(details);
        delete details.dataset.accordionAnimating;
        details.open = opening;
        if (opening) reveal(details);
        return;
      }

      // Measure the destination layout without using the scaled summary's height.
      details.open = opening;
      const endHeight = details.getBoundingClientRect().height;
      details.open = true;
      details.dataset.accordionAnimating = opening ? "opening" : "closing";
      const animation = details.animate(
        [{ height: startHeight + "px" }, { height: endHeight + "px" }],
        { duration: 290, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" }
      );
      transitions.set(details, { animation, opening });
      animation.onfinish = () => {
        details.open = opening;
        animation.cancel();
        transitions.delete(details);
        delete details.dataset.accordionAnimating;
        if (opening && details.isConnected) reveal(details);
      };
    });
  }

  /* ---------- Монтирование ---------- */
  function mount() {
    let isFirstVisit = false;
    try {
      const key = "sz-first-arrival-seen";
      isFirstVisit = !sessionStorage.getItem(key);
      if (isFirstVisit) sessionStorage.setItem(key, "1");
    } catch { /* Page navigation still works without storage. */ }
    if ((isFirstVisit || document.documentElement.hasAttribute("data-page-reload")) &&
        !document.documentElement.hasAttribute("data-page-repeat")) document.body.dataset.firstArrival = "";

    document.body.insertAdjacentHTML("afterbegin", ICONS);
    $("#chrome-top").outerHTML = chromeTop();
    $("#chrome-bottom").outerHTML = chromeBottom();
    mountAuthenticity();
    $$("[data-href]").forEach((el) => { el.href = href(el.dataset.href); });
    $$("[data-contact-phone]").forEach((link) => {
      const phone = CONTACTS[link.dataset.contactPhone];
      if (!phone) return;
      link.href = "tel:" + phone.tel;
      link.textContent = phone.display;
    });
    $$("[data-office-map]").forEach((link) => { link.href = CONTACTS.officeMap; });
    $$("[data-chorsu-map]").forEach((link) => { link.href = CONTACTS.chorsuMap; });
    $$("[data-social-link]").forEach((link) => { link.href = CONTACTS.socials[link.dataset.socialLink]; });

    $("#regionSelect").addEventListener("change", (event) => {
      const code = event.target.value;
      if (!isRegion(code)) return;
      state.region = code;
      delete event.target.dataset.regionPending;
      store.set("sz-region", code);
    });
    detectRegion();

    $(".lang").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.lang = b.dataset.lang; store.set("sz-lang", state.lang); applyLang();
    });
    const header = $("#header");
    const updateHeaderHeight = () => document.documentElement.style.setProperty("--header-height", header.offsetHeight + "px");
    updateHeaderHeight();
    if (window.ResizeObserver) new ResizeObserver(updateHeaderHeight).observe(header);
    else addEventListener("resize", updateHeaderHeight);

    const backTop = $("#backTop");
    const homeLink = $(".header-row .logo", header);
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let returnToTopTimer = 0;
    const updateBackTop = () => {
      const visible = !returnToTopTimer && scrollY > 320;
      backTop.classList.toggle("is-visible", visible);
      backTop.inert = !visible;
    };
    const waitForScrollToSettle = () => {
      clearTimeout(returnToTopTimer);
      // If the return is interrupted above the threshold, make the button available again.
      returnToTopTimer = setTimeout(() => {
        returnToTopTimer = 0;
        updateBackTop();
      }, 180);
    };
    backTop.addEventListener("click", () => {
      if (document.activeElement === backTop) homeLink.focus({ preventScroll: true });
      waitForScrollToSettle();
      updateBackTop();
      scrollTo({ top: 0, behavior: reduceMotion.matches ? "instant" : "smooth" });
    });
    const onScroll = () => {
      header.classList.toggle("is-scrolled", scrollY > 50);
      if (returnToTopTimer) waitForScrollToSettle();
      updateBackTop();
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#search").focus(); } });
    $("#search").addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      if (document.body.dataset.page !== "catalog") { sessionStorage.setItem("sz-q", $("#search").value); location.href = href("catalog"); }
    });
    syncBadges();
  }

  window.SZ = { SPA, CONTACTS, T, t, CATALOG, PRODUCTS, MODELS, CATS, METALS, byId, state, store, money, grams, sizeLabel, spec, catName, date, esc, searchKey, href, pageOf, onRoute, extend, $, $$, toast, fadeSection,
    addToCart, removeOneFromCart, offer, lineOffer, defaultSize, toggleFav, saveCart, cartCount, syncBadges, productCard, renderProductCards, onChange: (fn) => listeners.push(fn), applyLang, route };

  mount();
  function updateRoute() {
    cancelAnimationFrame(routeFrame);
    routeFrame = 0;
    if (SPA) delete document.body.dataset.firstArrival;
    SPA ? route() : runRoute();
    if (!SPA && (page === "info" || page === "home")) {
      const id = decodeURIComponent(location.hash.slice(1));
      document.getElementById(id)?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
    }
  }
  let routeFrame = 0;
  const scheduleRoute = () => {
    cancelAnimationFrame(routeFrame);
    routeFrame = requestAnimationFrame(updateRoute);
  };
  addEventListener("hashchange", scheduleRoute);
  addEventListener("popstate", scheduleRoute);
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        link.hasAttribute("download") || link.target && link.target !== "_self") return;
    const target = new URL(link.href);
    const samePage = window.szNavigation?.samePage(target.pathname) ?? target.pathname === location.pathname;
    if (target.origin !== location.origin || !samePage ||
        target.search !== location.search) return;
    event.preventDefault();
    if (target.hash === location.hash) return;
    const next = new URL(location.href);
    next.hash = target.hash;
    history.pushState(null, "", next.href);
    updateRoute();
  });
  addEventListener("pagehide", () => { delete document.body.dataset.firstArrival; });
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    document.documentElement.dataset.pageRepeat = "";
    $$('[data-arrival="pending"]').forEach((element) => { delete element.dataset.arrival; });
  });
  // страницы подключаются после core.js и вызывают SZ.applyLang() сами (см. SZ.start)
  window.SZ.start = async () => {
    try {
      applyLang();
      SPA ? route() : runRoute();
      trackTabFocus();
      mountDropdowns();
      mountMediaLoading();
      mountAccordions();
      // Measure and reveal with the final font, translations and custom controls.
      if (document.fonts) {
        await document.fonts.load('400 15px "Manrope"');
        await document.fonts.ready;
      }
    } finally {
      mountSelectionHighlights();
      mountPageArrival();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.szRevealPage?.();
      }));
    }
  };
})();
