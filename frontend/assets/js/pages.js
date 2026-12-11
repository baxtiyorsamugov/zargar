// SOFIZAR — информация для покупателей и контакты.
(() => {
  const { t, CONTACTS, extend, onRoute, toast, $, $$, onChange } = SZ;

  // Правила эксплуатации, хранения и гарантийные условия — текст компании (SOFIZAR_Jewelry_Care_Warranty_RU_UZ_EN.docx), без изменений
  const CARE = {
    "ru": {
      "title": "Правила эксплуатации, хранения и гарантийные условия ювелирных изделий",
      "greet": "Уважаемые покупатели!",
      "intro": "Ювелирные изделия требуют бережного обращения и соблюдения определённых правил эксплуатации и хранения. Чтобы сохранить первоначальный внешний вид, качество и красоту ваших украшений, рекомендуем ознакомиться со следующими рекомендациями.",
      "sections": [
        [
          "Правила эксплуатации",
          [
            [
              "1.1",
              "Избегайте механических повреждений ювелирных изделий, ударов, падений, деформации и других воздействий, которые могут повлиять на их внешний вид и целостность."
            ],
            [
              "1.2",
              "Рекомендуется снимать ювелирные изделия перед сном; при выполнении бытовых, садово-огородных, ремонтных и других физических работ; при посещении бассейна, бани, сауны и во время водных процедур."
            ],
            [
              "1.3",
              "Избегайте контакта украшений с водой, кислотами, щелочами, моющими и стиральными средствами, веществами, содержащими хлор, йод, ртуть и серу, а также с парфюмерией, дезодорантами, косметикой, скрабами и другими химическими веществами. Особое внимание следует уделять полым цепям и замкам: попадание и скопление воды внутри таких элементов может привести к изменению их цвета и внешнего вида."
            ],
            [
              "1.4",
              "Не подвергайте ювелирные изделия воздействию открытого огня, высоких температур и иных неблагоприятных излучений. Избегайте чрезмерного трения отдельных элементов украшений."
            ],
            [
              "1.5",
              "Изделия с природными и синтетическими вставками требуют особенно бережного обращения. Камни могут быть хрупкими и повреждаться или раскалываться даже при сильном ударе."
            ]
          ]
        ],
        [
          "Правила хранения и ухода",
          [
            [
              "2.1",
              "Храните ювелирные изделия в индивидуальных футлярах или шкатулках с мягкой внутренней обивкой."
            ],
            [
              "2.2",
              "Не рекомендуется хранить несколько украшений вместе без индивидуальной защиты, поскольку при соприкосновении они могут царапать и повреждать друг друга."
            ],
            [
              "2.3",
              "Не оставляйте ювелирные изделия вблизи отопительных приборов, батарей, а также в помещениях с повышенной влажностью, в том числе в ванной комнате."
            ],
            [
              "2.4",
              "При регулярном ношении рекомендуется проводить бережную чистку ювелирных изделий один раз в 2–3 месяца с учётом особенностей материала и наличия вставок."
            ]
          ]
        ],
        [
          "Гарантийные условия",
          [
            [
              "3.1",
              "Гарантийный срок на выявление заводских (производственных) недостатков ювелирных изделий составляет 7 (семь) календарных дней с момента передачи товара Покупателю."
            ],
            [
              "3.2",
              "Гарантия распространяется исключительно на заводские (производственные) недостатки, возникшие по вине Продавца. При обнаружении таких недостатков Покупатель вправе обратиться с требованием о безвозмездном устранении недостатков либо замене изделия."
            ],
            [
              "3.3",
              "Для рассмотрения гарантийного обращения необходимо соблюдение следующих условий: бирка изделия с прикреплённой заводской пломбой должна быть сохранена, не утеряна и не оторвана от изделия; изделие не должно иметь следов эксплуатации (ношения), механических повреждений или иных повреждений, возникших после передачи Покупателю; выявленный недостаток должен иметь производственный характер и не являться следствием неправильной эксплуатации или хранения изделия."
            ],
            [
              "3.4",
              "Гарантия не распространяется на повреждения, возникшие вследствие нарушения правил эксплуатации и хранения, механических воздействий, контакта с химическими веществами, а также естественного износа изделия."
            ]
          ]
        ],
        ["Порядок возврата и обмена ювелирных изделий", [["4.1", "В соответствии с пунктом 99 Правил розничной торговли, утверждённых постановлением Кабинета Министров Республики Узбекистан от 13 февраля 2003 года № 75, ювелирные изделия из драгоценных металлов и драгоценных камней возврату и обмену не подлежат."], ["4.2", "Исключение составляют случаи, когда выявлены недостатки, о которых продавец не сообщил до момента покупки, когда государственное пробирное клеймо или оттиск пробы установленного образца на изделии не соответствует фактической пробе сплава, а также когда характеристики изделия не соответствуют сведениям, указанным на опломбированном ярлыке."], ["4.3", "Правовое основание — постановление Кабинета Министров Республики Узбекистан от 13 февраля 2003 года № 75, пункт 99. Официальный источник — <a href=\"https://lex.uz/docs/243233\" target=\"_blank\" rel=\"noopener\">lex.uz/docs/243233</a>."]]]
      ]
    },
    "uz": {
      "title": "Zargarlik buyumlaridan foydalanish, ularni saqlash va kafolat shartlari",
      "greet": "Hurmatli xaridorlar!",
      "intro": "Zargarlik buyumlari o‘zining dastlabki ko‘rinishi, sifati va chiroyini saqlab qolishi uchun ulardan ehtiyotkorlik bilan foydalanish hamda to‘g‘ri saqlash talab etiladi. Shu sababli quyidagi tavsiyalar bilan tanishib chiqishingizni so‘raymiz.",
      "sections": [
        [
          "Foydalanish qoidalari",
          [
            [
              "1.1",
              "Zargarlik buyumlarini zarba, tushib ketish, deformatsiya, ortiqcha ishqalanish va boshqa mexanik shikastlanishlardan asrang."
            ],
            [
              "1.2",
              "Quyidagi holatlarda zargarlik buyumlarini yechib qo‘yish tavsiya etiladi: uxlashdan oldin; uy-ro‘zg‘or, bog‘-tomorqa, ta’mirlash va boshqa jismoniy ishlarni bajarish vaqtida; basseyn, hammom, sauna va boshqa suv bilan bog‘liq joylarga tashrif buyurganda."
            ],
            [
              "1.3",
              "Zargarlik buyumlarini suv, kislotalar, ishqorlar, yuvish va kir yuvish vositalari, xlor, yod, simob va oltingugurt saqlovchi moddalar, shuningdek, atir-upa, dezodorant, kosmetika, skrab va boshqa kimyoviy vositalar bilan kontaktda bo‘lishidan saqlang. Ayniqsa, ichi bo‘sh zanjirlar va ularning qulflariga e’tibor bering. Bunday qismlarning ichiga suv kirishi va to‘planishi buyum rangining hamda tashqi ko‘rinishining o‘zgarishiga olib kelishi mumkin."
            ],
            [
              "1.4",
              "Zargarlik buyumlarini ochiq olov, yuqori harorat va mahsulotga zarar yetkazishi mumkin bo‘lgan boshqa nurlanishlar ta’siridan saqlang. Buyum qismlarining ortiqcha ishqalanishiga yo‘l qo‘ymang."
            ],
            [
              "1.5",
              "Tabiiy va sintetik toshlar bilan bezatilgan zargarlik buyumlari alohida ehtiyotkorlikni talab qiladi. Toshlar mo‘rt bo‘lishi mumkin va kuchli zarba natijasida shikastlanishi yoki yorilishi ehtimoli mavjud."
            ]
          ]
        ],
        [
          "Saqlash va parvarish qilish qoidalari",
          [
            [
              "2.1",
              "Zargarlik buyumlarini ichki qismi yumshoq material bilan qoplangan alohida qutilarda yoki maxsus futlyarlarda saqlang."
            ],
            [
              "2.2",
              "Bir nechta zargarlik buyumlarini alohida himoyasiz bitta qutida saqlash tavsiya etilmaydi. Chunki ular bir-biriga tegishi natijasida tirnalishi yoki shikastlanishi mumkin."
            ],
            [
              "2.3",
              "Zargarlik buyumlarini isitish moslamalari, radiatorlar yaqinida hamda namligi yuqori bo‘lgan xonalarda, jumladan, hammomda qoldirmang."
            ],
            [
              "2.4",
              "Zargarlik buyumlaridan muntazam foydalanilganda, ularni material xususiyatlari va toshlarning mavjudligini hisobga olgan holda har 2–3 oyda bir marta ehtiyotkorlik bilan tozalash tavsiya etiladi."
            ]
          ]
        ],
        [
          "Kafolat shartlari",
          [
            [
              "3.1",
              "Zargarlik buyumlaridagi zavod (ishlab chiqarish) nuqsonlarini aniqlash uchun kafolat muddati tovar Xaridorga topshirilgan kundan boshlab 7 (yetti) kalendar kunni tashkil etadi."
            ],
            [
              "3.2",
              "Kafolat faqat Sotuvchining aybi bilan yuzaga kelgan zavod (ishlab chiqarish) nuqsonlariga nisbatan qo‘llaniladi. Bunday nuqsonlar aniqlangan taqdirda, Xaridor nuqsonlarni bepul bartaraf etishni yoki buyumni almashtirishni talab qilish huquqiga ega."
            ],
            [
              "3.3",
              "Kafolat bo‘yicha murojaat ko‘rib chiqilishi uchun quyidagi shartlarga rioya qilinishi lozim: buyumga biriktirilgan zavod plombali yorlig‘i saqlangan, yo‘qolmagan va buyumdan uzib olinmagan bo‘lishi kerak; buyumdan foydalanilmagan (taqilmagan), unda mexanik yoki Xaridorga topshirilgandan keyin yuzaga kelgan boshqa shikastlanishlar bo‘lmasligi kerak; aniqlangan nuqson ishlab chiqarish bilan bog‘liq bo‘lishi va buyumdan noto‘g‘ri foydalanish yoki uni noto‘g‘ri saqlash oqibatida yuzaga kelmagan bo‘lishi kerak."
            ],
            [
              "3.4",
              "Foydalanish va saqlash qoidalariga rioya qilmaslik, mexanik ta’sirlar, kimyoviy moddalar bilan aloqa qilish yoki buyumning tabiiy eskirishi natijasida yuzaga kelgan shikastlanishlarga kafolat tatbiq etilmaydi."
            ]
          ]
        ],
        ["Zargarlik buyumlarini qaytarish va almashtirish tartibi", [["4.1", "O‘zbekiston Respublikasi Vazirlar Mahkamasining 2003-yil 13-fevraldagi 75-son qarori bilan tasdiqlangan Chakana savdo qoidalarining 99-bandiga muvofiq, qimmatbaho metallar va qimmatbaho toshlardan tayyorlangan zargarlik buyumlari qaytarilmaydi va almashtirilmaydi."], ["4.2", "Bundan sotuvchi tomonidan xarid vaqtiga qadar ma’lum qilinmagan nuqsonlar aniqlangan, buyumdagi davlat probir tamg‘asi yoki belgilangan namunadagi proba belgisi haqiqiy qotishma probasiga muvofiq bo‘lmagan, shuningdek buyum xususiyatlari oplombalangan yorliqda ko‘rsatilgan ma’lumotlarga mos kelmagan holatlar mustasno."], ["4.3", "Huquqiy asos — O‘zbekiston Respublikasi Vazirlar Mahkamasining 2003-yil 13-fevraldagi 75-son qarori, 99-band. Rasmiy manba — <a href=\"https://lex.uz/docs/243233\" target=\"_blank\" rel=\"noopener\">lex.uz/docs/243233</a>."]]]
      ]
    },
    "en": {
      "title": "Jewelry care, storage and warranty conditions",
      "greet": "Dear Customers,",
      "intro": "Jewelry requires proper care and careful handling to maintain its original appearance, quality and beauty. To help preserve your jewelry in the best possible condition, please follow the recommendations below.",
      "sections": [
        [
          "Jewelry Care and Usage Guidelines",
          [
            [
              "1.1",
              "Avoid exposing jewelry to impacts, drops, deformation, excessive friction or any other mechanical damage that may affect its appearance or integrity."
            ],
            [
              "1.2",
              "We recommend removing your jewelry before going to sleep; when performing household, gardening, repair or other physical activities; and before visiting swimming pools, baths, saunas or engaging in water-related activities."
            ],
            [
              "1.3",
              "Avoid contact with water, acids, alkalis, cleaning and laundry detergents, substances containing chlorine, iodine, mercury or sulfur, as well as perfumes, deodorants, cosmetics, scrubs and other chemical products. Special care should be taken with hollow chains and their clasps. Water entering and accumulating inside these components may cause discoloration and changes in their appearance."
            ],
            [
              "1.4",
              "Do not expose jewelry to open flames, high temperatures or other harmful radiation. Avoid excessive friction between the individual components of your jewelry."
            ],
            [
              "1.5",
              "Jewelry featuring natural or synthetic gemstones requires particularly careful handling. Gemstones may be fragile and can become damaged or crack as a result of strong impacts."
            ]
          ]
        ],
        [
          "Storage and Maintenance Guidelines",
          [
            [
              "2.1",
              "Store jewelry in individual cases or jewelry boxes lined with soft material."
            ],
            [
              "2.2",
              "Avoid storing multiple jewelry pieces together without individual protection, as they may scratch or damage one another when in contact."
            ],
            [
              "2.3",
              "Keep jewelry away from heating appliances, radiators and areas with high humidity, including bathrooms."
            ],
            [
              "2.4",
              "For jewelry worn regularly, gentle cleaning is recommended once every 2–3 months, taking into account the material and any gemstones or decorative elements."
            ]
          ]
        ],
        [
          "Warranty Conditions",
          [
            [
              "3.1",
              "The warranty period for identifying manufacturing defects in jewelry is 7 (seven) calendar days from the date the goods are delivered to the Buyer."
            ],
            [
              "3.2",
              "The warranty applies exclusively to manufacturing defects attributable to the Seller. If such defects are identified, the Buyer is entitled to request free correction of the defects or replacement of the jewelry item."
            ],
            [
              "3.3",
              "The following conditions must be met for a warranty claim to be considered: the original product tag with its attached factory seal must be retained, must not be lost or detached from the jewelry item; the jewelry item must be unworn and unused, with no mechanical damage or other damage occurring after delivery to the Buyer; the identified defect must be of a manufacturing nature and must not have resulted from improper use or storage of the jewelry item."
            ],
            [
              "3.4",
              "The warranty does not cover damage resulting from failure to follow the usage and storage guidelines, mechanical impact, contact with chemical substances or normal wear and tear."
            ]
          ]
        ],
        ["Jewelry returns and exchanges", [["4.1", "Under clause 99 of the Retail Trade Rules approved by Resolution No. 75 of the Cabinet of Ministers of the Republic of Uzbekistan dated 13 February 2003, jewelry made of precious metals and precious stones cannot be returned or exchanged."], ["4.2", "Exceptions are cases where defects are found that the seller did not disclose before the purchase, where the state assay hallmark or the standard fineness mark on the item does not match the actual fineness of the alloy, or where the item's characteristics do not match the information on the sealed tag."], ["4.3", "Legal basis — Resolution No. 75 of the Cabinet of Ministers of the Republic of Uzbekistan dated 13 February 2003, clause 99. Official source — <a href=\"https://lex.uz/docs/243233\" target=\"_blank\" rel=\"noopener\">lex.uz/docs/243233</a>."]]]
      ]
    }
  };

  extend({
    uz: {
      infoSub: "Yetkazib berish, toʻlov, kafolat va aloqa maʼlumotlari",
      careWarranty: "Parvarish va kafolat", warrantyDays: "kun", warrantyKey: "Zavod nuqsonlariga kafolat — buyum topshirilgan kundan boshlab. Buyumga biriktirilgan plombali yorliqni saqlang.",
      deliveryCards: [["i-store", "Doʻkondan olib ketish", "Bepul", "Ertaga tayyor. Tayyorligi haqida xabardan soʻng buyurtma 48 soat saqlanadi."], ["i-truck", "Oʻzbekiston boʻylab yetkazib berish", "Bepul", "Oʻzbekiston boʻylab 2–3 kun. Buyurtma asosidagi buyumlar — 10 ish kunigacha."]],
      deliveryNote: "Viloyatlarga yetkazib berish tez orada.",
      paymentCards: [["i-card", "Bank kartasi", "Uzcard, Humo, Visa — buyurtma berishda saytda onlayn."], ["i-qr", "Onlayn toʻlov", "Karta yoki QR orqali toʻgʻridan-toʻgʻri saytda."]],
      openMap: "Xaritada ochish", copyPhone: "Raqamni nusxalash", copied: "Raqam nusxalandi",
      faqs: [["Razmerimni bilmasam nima qilaman?", "Mahsulot sahifasidagi «Razmerni qanday bilish» jadvalidan foydalaning yoki doʻkonga keling — bepul oʻlchab beramiz."],
        ["Buyurtma qachon qabul qilinadi?", "Buyurtma faqat onlayn toʻlovdan soʻng qabul qilinadi. Toʻlanmagan buyurtma 30 daqiqadan keyin bekor qilinadi. Tayyorligi haqida xabardan soʻng toʻlangan buyurtma doʻkonda 48 soat saqlanadi."],
        ["Saytda onlayn toʻlash mumkinmi?", "Ha, toʻlov faqat onlayn — Uzcard, Humo yoki Visa karta orqali. Naqd pul qabul qilinmaydi."],
        ["Bonus ballar qanday ishlaydi?", "Har bir xariddan 1% ball qaytadi. Ballar bilan keyingi buyurtmaning 30% gacha toʻlash mumkin."],
        ["Sovgʻa qadoqlash bormi?", "Ha, har bir buyurtma bepul sovgʻa qutisida beriladi."],
        ["Kafolat bormi?", "Ha, zavod (ishlab chiqarish) nuqsonlariga buyum topshirilgan kundan boshlab 7 kalendar kun. Buyumga biriktirilgan zavod plombali yorliq saqlangan va buyum taqilmagan boʻlishi kerak. Batafsil — «Parvarish va kafolat» boʻlimida."],
        ["Buyumni qaytarish yoki almashtirish mumkinmi?", "Qonunga ko‘ra (VM 75-son qarori, 99-band) zargarlik buyumlari qaytarilmaydi va almashtirilmaydi. Istisno — oldindan aytilmagan nuqson, proba mos kelmasligi yoki buyum plombali yorliqdagi maʼlumotlarga mos kelmasligi. Batafsil — «Parvarish va kafolat» boʻlimida."]],
    },
    ru: {
      infoSub: "Доставка, оплата, гарантия и контакты",
      careWarranty: "Уход и гарантия", warrantyDays: "дней", warrantyKey: "Гарантия на заводские недостатки — с момента передачи изделия. Сохраняйте бирку с заводской пломбой.",
      deliveryCards: [["i-store", "Самовывоз из магазина", "Бесплатно", "Готово завтра. Заказ ждёт 48 часов после уведомления о готовности."], ["i-truck", "Доставка по Узбекистану", "Бесплатно", "По всему Узбекистану 2–3 дня. Изделия под заказ — до 10 рабочих дней."]],
      deliveryNote: "Доставка в регионы — скоро.",
      paymentCards: [["i-card", "Банковская карта", "Uzcard, Humo, Visa — онлайн при оформлении заказа на сайте."], ["i-qr", "Онлайн-оплата", "Картой или по QR прямо на сайте."]],
      openMap: "Открыть на карте", copyPhone: "Скопировать номер", copied: "Номер скопирован",
      faqs: [["Не знаю свой размер — что делать?", "Откройте таблицу «Как узнать размер» на странице товара или приходите в магазин — измерим бесплатно."],
        ["Когда заказ принимается?", "Заказ принимается только после онлайн-оплаты. Неоплаченный заказ отменяется через 30 минут. Оплаченный заказ на самовывоз ждёт в магазине 48 часов после уведомления о готовности."],
        ["Можно оплатить на сайте?", "Да, оплата только онлайн — картой Uzcard, Humo или Visa. Наличные не принимаем."],
        ["Как работают бонусы?", "С каждой покупки возвращаем 1% баллами. Баллами можно оплатить до 30% следующего заказа."],
        ["Есть подарочная упаковка?", "Да, каждый заказ бесплатно упаковываем в подарочную коробку."],
        ["Есть ли гарантия?", "Да, на заводские (производственные) недостатки — 7 календарных дней с момента передачи изделия. Бирка с заводской пломбой должна быть сохранена, а изделие — без следов ношения. Подробнее — в разделе «Уход и гарантия»."],
        ["Можно ли вернуть или обменять изделие?", "По закону (постановление КМ № 75, п. 99) ювелирные изделия возврату и обмену не подлежат. Исключения — недостатки, о которых не сообщили заранее, несоответствие пробы или расхождение с данными на опломбированном ярлыке. Подробнее — в разделе «Уход и гарантия»."]],
    },
    en: {
      infoSub: "Delivery, payment, warranty and contact details",
      careWarranty: "Care & warranty", warrantyDays: "days", warrantyKey: "Warranty on manufacturing defects — from the day the item is delivered. Keep the tag with the factory seal.",
      deliveryCards: [["i-store", "Store pickup", "Free", "Ready tomorrow. We hold the order for 48 hours after the ready notice."], ["i-truck", "Delivery across Uzbekistan", "Free", "2–3 days across Uzbekistan. Made-to-order pieces — up to 10 working days."]],
      deliveryNote: "Delivery to other regions is coming soon.",
      paymentCards: [["i-card", "Bank card", "Uzcard, Humo, Visa — online when you place an order."], ["i-qr", "Online payment", "By card or QR right on the website."]],
      openMap: "Open in maps", copyPhone: "Copy number", copied: "Number copied",
      faqs: [["I don't know my size. What should I do?", "Use the “How to find your size” table on the product page or visit our store for a free sizing."],
        ["When is my order accepted?", "Orders are accepted only after online payment. An unpaid order is cancelled after 30 minutes. A paid pickup order waits in the store for 48 hours after the ready notice."],
        ["Can I pay online?", "Yes, payment is online only — by Uzcard, Humo or Visa card. We do not accept cash."],
        ["How do bonus points work?", "Get 1% back in points on every purchase. Points can cover up to 30% of your next order."],
        ["Do you offer gift wrapping?", "Yes, every order comes in a free gift box."],
        ["Is there a warranty?", "Yes, on manufacturing defects — 7 calendar days from the day the item is delivered. The tag with the factory seal must be kept and the item must be unworn. See “Care & warranty” for details."],
        ["Can I return or exchange an item?", "By law (Cabinet of Ministers Resolution No. 75, clause 99), jewelry cannot be returned or exchanged. Exceptions: undisclosed defects, a fineness mismatch, or a mismatch with the sealed tag. See “Care & warranty” for details."]],
    },
  });

  /* ---------- Покупателям ---------- */
  const info = $('main[data-page="info"]');
  if (!info) return;
  onChange(() => {
    const card = ([ico, h, s, p]) => `<div class="info-card"><span class="choice-ico"><svg class="ico"><use href="#${ico}"/></svg></span><span><b>${h}</b>${p ? `<em>${s}</em><small>${p}</small>` : `<small>${s}</small>`}</span></div>`;
    $("#deliveryCards", info).innerHTML = t("deliveryCards").map(card).join("");
    renderCare();
    $("#paymentCards", info).innerHTML = t("paymentCards").map(([i, h, s]) => card([i, h, s])).join("");
    const open = $$("#faqList details[open]", info).map((d) => d.dataset.i);
    $("#faqList", info).innerHTML = t("faqs").map(([q, a], i) => `<details class="acc" data-i="${i}" ${open.includes(String(i)) || (!open.length && i === 0) ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("");
  });
  // «Уход и гарантия»: ключевой факт (7 дней) и три раздела правил аккордеоном
  function renderCare() {
    const c = CARE[SZ.state.lang] || CARE.ru;
    const open = $$("#careList details[open]", info).map((d) => d.dataset.i);
    // перечисления «…: а; б; в» показываем списком, текст не меняем
    const item = ([n, text]) => {
      const colon = text.indexOf(": ");
      const parts = colon > 0 && text.includes("; ") ? text.slice(colon + 2).replace(/\.$/, "").split("; ") : null;
      return `<li><span class="care-n">${n}</span><div>${parts ? `${text.slice(0, colon + 1)}<ul>${parts.map((p) => `<li>${p}</li>`).join("")}</ul>` : text}</div></li>`;
    };
    $("#careTitle", info).textContent = c.title;
    $("#careIntro", info).innerHTML = `<b>${c.greet}</b> ${c.intro}`;
    $("#careKey", info).innerHTML = `<span class="care-days"><b>7</b><small>${t("warrantyDays")}</small></span><p>${t("warrantyKey")}</p>`;
    $("#careList", info).innerHTML = c.sections.map(([h, items], i) =>
      `<details class="acc" data-i="${i}" ${open.includes(String(i)) || (!open.length && i === 2) ? "open" : ""}><summary>${i + 1}. ${h}</summary><ol class="care-items">${items.map(item).join("")}</ol></details>`).join("");
  }
  const infoNav = $("#infoNav", info);
  $$("a[data-sec]", infoNav).forEach((a) => { a.href = "#" + a.dataset.sec; });
  const mark = (id) => $$("a[data-sec]", infoNav).forEach((a) => {
    const selected = a.dataset.sec === id;
    a.classList.toggle("is-current", selected);
    if (selected) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
  let scrollingTo = null;
  let scrollTimer = 0;
  infoNav.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-sec]");
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.dataset.sec);
    if (!target) return;
    event.preventDefault();
    scrollingTo = target.id;
    mark(scrollingTo);
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
    settleScroll();
  });
  function settleScroll() {
    if (!scrollingTo) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { scrollingTo = null; }, 180);
  }
  addEventListener("scroll", settleScroll, { passive: true });
  onRoute((r) => {
    if (SZ.pageOf(r) !== "info") return;
    const id = r === "info" ? "delivery" : r; mark(id);
  });
  // подсветка раздела при прокрутке
  const io = new IntersectionObserver((es) => {
    if (!scrollingTo) es.forEach((e) => e.isIntersecting && mark(e.target.id));
  }, { rootMargin: "-40% 0px -55% 0px" });
  $$(".info-sec", info).forEach((s) => io.observe(s));
  info.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy-phone]");
    const phone = CONTACTS[button?.dataset.copyPhone]?.tel;
    if (!phone) return;
    try { await navigator.clipboard.writeText(phone); toast(t("copied")); }
    catch { toast(phone); }
  });
})();
