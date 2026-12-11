// SOFIZAR — approved brand story, loaded only on the About page.
(() => {
  const { state, esc, extend, onChange, $ } = SZ;
  const root = $('main[data-page="about"]');
  if (!root) return;
  const copy = {
  "ru": {
    "title": "История, воплощённая в золоте",
    "lead": "За каждым украшением стоит история. История мастерства, традиций, вдохновения и стремления к совершенству.",
    "introTitle": "Ювелирный бренд Узбекистана",
    "summary": [
      "SOFIZAR — ювелирный бренд Узбекистана, в котором более 25 лет опыта сочетаются с современными европейскими технологиями и любовью к ювелирному искусству."
    ],
    "historyTitle": "История, которая началась более 25 лет назад",
    "historyIntro": [
      "Хотя бренд SOFIZAR официально был основан в 2021 году, его история берёт начало в далёком 2000 году."
    ],
    "timeline": [
      [
        "2000",
        "Казахстан — первые шаги",
        "Именно тогда основатели компании сделали свои первые шаги в ювелирном производстве в Казахстане. Увлечение ювелирным искусством, внимание к деталям и стремление создавать красивые украшения стали основой будущего бренда."
      ],
      [
        "2010",
        "Турция — новая глава",
        "В 2010 году началась новая глава этой истории. Основатели расширили свою деятельность и организовали ювелирное производство в Турции — стране с богатыми традициями ювелирного мастерства. Этот этап позволил объединить накопленный опыт с новыми технологиями, расширить профессиональные знания и сформировать собственный взгляд на современное ювелирное производство."
      ],
      [
        "2021",
        "Узбекистан — SOFIZAR",
        "Спустя два десятилетия, в 2021 году, накопленный международный опыт получил новое воплощение — в Узбекистане был основан бренд SOFIZAR."
      ]
    ],
    "historyOutro": "Так началась новая история бренда, который объединил традиции, мастерство и современные технологии.",
    "chapters": [
      [
        "Искусство создавать красоту",
        [
          "Сегодня SOFIZAR создаёт золотые украшения, которые становятся частью самых дорогих воспоминаний и важных моментов жизни.",
          "Элегантные кольца, изящные серьги, утончённые браслеты, разнообразные цепочки и очаровательные детские серьги — каждое направление коллекции отражает стремление бренда сочетать красоту, качество и современный дизайн.",
          "Мы верим, что ювелирные украшения — это гораздо больше, чем драгоценный металл. Это символ любви, семейных традиций, достижений и особенных событий.",
          "Украшения сопровождают нас в самые значимые моменты жизни, становятся памятными подарками и передаются из поколения в поколение.",
          "Именно поэтому каждое изделие SOFIZAR создаётся с особым вниманием к деталям."
        ]
      ],
      [
        "От золота Узбекистана до итальянских технологий",
        [
          "Качество настоящего ювелирного украшения начинается задолго до того, как оно приобретает свою окончательную форму.",
          "Основой изделий SOFIZAR служит золото, поставляемое крупнейшими производителями драгоценных металлов Узбекистана — Навоийским и Алмалыкским горно-металлургическими комбинатами.",
          "Для создания ювелирных сплавов компания использует лигатуры из Италии. Эти материалы позволяют получать сплавы с необходимыми характеристиками, сочетая прочность, красоту и долговечность украшений.",
          "Особая гордость SOFIZAR — современное производство, оснащённое оборудованием, импортированным из Европы и Турции.",
          "Международный производственный опыт, современные технологии и внимательное отношение к каждому этапу изготовления позволяют нам создавать ювелирные изделия, отвечающие высоким требованиям к качеству и эстетике."
        ]
      ],
      [
        "Традиции прошлого. Технологии будущего.",
        [
          "За более чем четверть века основатели SOFIZAR прошли путь от первых производственных проектов в Казахстане до создания собственного бренда в Узбекистане.",
          "Каждый этап этой истории внёс свой вклад в философию компании.",
          "Казахстан стал началом профессионального пути. Турция подарила новый международный опыт и возможности технологического развития. А Узбекистан стал домом для бренда SOFIZAR, объединившего всё лучшее из многолетней истории его основателей.",
          "Сегодня компания продолжает развиваться, совершенствовать производство, изучать мировые ювелирные тенденции и создавать новые коллекции.",
          "При этом неизменным остаётся главное — стремление создавать украшения, которые приносят радость, подчёркивают индивидуальность и сохраняют свою ценность на долгие годы."
        ]
      ],
      [
        "SOFIZAR — больше, чем украшения",
        [
          "Для нас золото — не просто драгоценный металл. Это материал, способный хранить чувства, воспоминания и истории целых поколений.",
          "Мы создаём украшения для самых важных моментов вашей жизни: первых подарков, признаний в любви, семейных торжеств и достижений, которыми хочется гордиться.",
          "Каждое украшение может стать началом новой истории. И мы рады быть её частью."
        ]
      ]
    ],
    "documents": "Документы компании",
    "registration": "Регистрация юридического лица",
    "trademark": "Свидетельство на товарный знак",
    "retailNotice": "Уведомление о розничной торговле ювелирными изделиями (интернет-магазин)",
    "productionNotice": "Уведомление о производстве ювелирных изделий",
    "ctaTitle": "Найдите украшение для своей истории",
    "ctaText": "Познакомьтесь с коллекциями SOFIZAR или свяжитесь с нами."
  },
  "en": {
    "title": "A story told in gold",
    "lead": "Behind every piece of jewelry is a story. A story of craftsmanship, tradition, inspiration and the pursuit of perfection.",
    "introTitle": "A jewelry brand from Uzbekistan",
    "summary": [
      "SOFIZAR is a jewelry brand from Uzbekistan where more than 25 years of experience meet modern European technology and a love for the art of jewelry."
    ],
    "historyTitle": "A story that began more than 25 years ago",
    "historyIntro": [
      "Although the SOFIZAR brand was officially founded in 2021, its story goes back to 2000."
    ],
    "timeline": [
      [
        "2000",
        "Kazakhstan — the first steps",
        "That was when the company's founders took their first steps in jewelry production in Kazakhstan. A passion for jewelry, attention to detail and a desire to create beautiful pieces laid the foundations of the future brand."
      ],
      [
        "2010",
        "Turkey — a new chapter",
        "In 2010, a new chapter began. The founders expanded their activities and established jewelry production in Turkey, a country with a rich tradition of craftsmanship. This stage brought together their experience and new technology, broadened their professional knowledge and shaped their own approach to modern jewelry production."
      ],
      [
        "2021",
        "Uzbekistan — SOFIZAR",
        "Two decades later, in 2021, this international experience found a new expression: the SOFIZAR brand was founded in Uzbekistan."
      ]
    ],
    "historyOutro": "A new story began for a brand bringing together tradition, craftsmanship and modern technology.",
    "chapters": [
      [
        "The art of creating beauty",
        [
          "Today, SOFIZAR creates gold jewelry that becomes part of cherished memories and important moments in life.",
          "Elegant rings, graceful earrings, refined bracelets, a variety of chains and charming children's earrings: every collection reflects the brand's desire to combine beauty, quality and contemporary design.",
          "We believe jewelry is much more than precious metal. It is a symbol of love, family traditions, achievements and special occasions.",
          "Jewelry accompanies us through life's most meaningful moments, becomes a treasured gift and passes from one generation to the next.",
          "That is why every SOFIZAR piece is made with particular attention to detail."
        ]
      ],
      [
        "From Uzbekistan's gold to Italian technology",
        [
          "The quality of a fine piece of jewelry begins long before it takes its final shape.",
          "SOFIZAR pieces are made from gold supplied by Uzbekistan's leading precious metal producers: the Navoi and Almalyk mining and metallurgical combines.",
          "The company uses master alloys from Italy to create its jewelry alloys. These materials provide the required properties, bringing together strength, beauty and durability.",
          "SOFIZAR takes particular pride in its modern production facilities, equipped with machinery imported from Europe and Turkey.",
          "International production experience, modern technology and care at every stage of manufacturing allow us to create jewelry that meets high standards of quality and aesthetics."
        ]
      ],
      [
        "Traditions of the past. Technologies of the future.",
        [
          "Over more than a quarter of a century, SOFIZAR's founders have progressed from their first production projects in Kazakhstan to creating their own brand in Uzbekistan.",
          "Every stage of this story has helped shape the company's philosophy.",
          "Kazakhstan marked the beginning of their professional journey. Turkey brought new international experience and opportunities for technological development. Uzbekistan became the home of SOFIZAR, a brand bringing together the best of its founders' experience.",
          "Today, the company continues to develop, improve its production, explore global jewelry trends and create new collections.",
          "One aim remains unchanged: to create jewelry that brings joy, expresses individuality and retains its value for years to come."
        ]
      ],
      [
        "SOFIZAR — more than jewelry",
        [
          "For us, gold is more than a precious metal. It is a material that can hold feelings, memories and the stories of generations.",
          "We create jewelry for the most important moments in your life: first gifts, declarations of love, family celebrations and achievements to be proud of.",
          "Every piece of jewelry can begin a new story. We are delighted to be part of it."
        ]
      ]
    ],
    "documents": "Company documents",
    "registration": "Company registration certificate",
    "trademark": "Trademark certificate",
    "retailNotice": "Notification on jewelry retail (online store)",
    "productionNotice": "Notification on jewelry manufacturing",
    "ctaTitle": "Find a piece for your story",
    "ctaText": "Explore SOFIZAR's collections or get in touch with us."
  },
  "uz": {
    "title": "Oltinda mujassam boʻlgan tarix",
    "lead": "Har bir taqinchoq ortida bir tarix bor. Mahorat, anʼanalar, ilhom va mukammallikka intilish tarixi.",
    "introTitle": "25 yildan ortiq tajriba. Bir brend — SOFIZAR.",
    "summary": [
      "SOFIZAR — Oʻzbekistonning zargarlik brendi. Unda 25 yildan ortiq tajriba zamonaviy Yevropa texnologiyalari hamda zargarlik sanʼatiga boʻlgan muhabbat bilan uygʻunlashgan.",
      "Biz anʼanalarni asrab, bugungi kun didiga mos, nafis va sifatli oltin taqinchoqlar yaratamiz. Har bir buyumga alohida eʼtibor va masʼuliyat bilan yondashamiz."
    ],
    "historyTitle": "25 yildan ortiq vaqt avval boshlangan yoʻl",
    "historyIntro": [
      "SOFIZAR brendi rasman 2021-yilda tashkil etilgan boʻlsa-da, uning tarixi 2000-yildan boshlanadi. Oʻsha yili kompaniya asoschilari Qozogʻistonda zargarlik ishlab chiqarish sohasidagi ilk qadamlarini qoʻyishgan.",
      "Zargarlik sanʼatiga qiziqish, tafsilotlarga eʼtibor va goʻzal taqinchoqlar yaratishga intilish boʻlajak brendning mustahkam poydevoriga aylandi."
    ],
    "timeline": [
      [
        "2000",
        "Qozogʻiston — ilk qadamlar",
        "Asoschilarimizning zargarlik ishlab chiqarishidagi professional yoʻli boshlandi."
      ],
      [
        "2010",
        "Turkiya — yangi tajriba",
        "Turkiyada zargarlik ishlab chiqarishi yoʻlga qoʻyildi. Xalqaro tajriba va yangi texnologiyalar oʻzlashtirildi."
      ],
      [
        "2021",
        "Oʻzbekiston — SOFIZAR",
        "Koʻp yillik xalqaro tajriba asosida Oʻzbekistonda SOFIZAR brendi tashkil etildi."
      ]
    ],
    "historyOutro": "Shu tariqa anʼanalar, mahorat va zamonaviy texnologiyalarni birlashtirgan brendning yangi tarixi boshlandi.",
    "chapters": [
      [
        "Goʻzallik yaratish sanʼati",
        [
          "Bugun SOFIZAR inson hayotidagi eng aziz xotiralar va muhim lahzalarning bir qismiga aylanadigan oltin taqinchoqlarni yaratadi.",
          "Nafis uzuklar, bejirim ziraklar, did bilan ishlangan bilaguzuklar, turli xil zanjirlar va bolalar uchun moʻljallangan yoqimli ziraklar — har bir kolleksiyamiz goʻzallik, sifat va zamonaviy dizayn uygʻunligini ifodalaydi.",
          "Taqinchoqlar hayotimizning eng muhim kunlarida bizga hamroh boʻladi, qadrli sovgʻaga aylanadi va avloddan avlodga oʻtadi. Shuning uchun SOFIZAR har bir mahsulotni eng kichik detaligacha eʼtibor bilan yaratadi."
        ]
      ],
      [
        "Oʻzbekiston oltinidan Italiya texnologiyalarigacha",
        [
          "Haqiqiy zargarlik buyumining sifati unga yakuniy shakl berilishidan ancha oldin boshlanadi.",
          "SOFIZAR mahsulotlarining asosini Oʻzbekistonning yirik qimmatbaho metall ishlab chiqaruvchilari — Navoiy va Olmaliq kon-metallurgiya kombinatlaridan yetkazib beriladigan oltin tashkil etadi.",
          "Zargarlik qotishmalarini tayyorlashda Italiyadan keltirilgan ligaturalardan foydalaniladi. Bu materiallar taqinchoqlarning mustahkamligi, goʻzalligi va uzoq xizmat qilishiga yordam beradi."
        ]
      ],
      [
        "Mahorat va aniqlik uygʻunligi",
        [
          "SOFIZAR faxrlanadigan jihatlardan biri — Yevropa va Turkiyadan keltirilgan uskunalar bilan jihozlangan zamonaviy ishlab chiqarish majmuasidir.",
          "Xalqaro tajriba, ilgʻor texnologiyalar va ishlab chiqarishning har bir bosqichiga sinchkovlik bilan yondashish bizga sifat hamda estetikaga qoʻyiladigan yuqori talablarga javob beradigan zargarlik buyumlarini yaratish imkonini beradi."
        ]
      ],
      [
        "Oʻtmish anʼanalari. Kelajak texnologiyalari.",
        [
          "Chorak asrdan ziyod vaqt davomida SOFIZAR asoschilari Qozogʻistondagi dastlabki ishlab chiqarish loyihalaridan Oʻzbekistonda oʻz brendini yaratishgacha boʻlgan yoʻlni bosib oʻtishdi.",
          "Qozogʻiston professional faoliyatning boshlanishi boʻldi. Turkiya yangi xalqaro tajriba va texnologik rivojlanish imkoniyatlarini berdi. Oʻzbekiston esa ushbu tajribalarni birlashtirgan SOFIZAR brendining vataniga aylandi."
        ]
      ],
      [
        "Doimo rivojlanish sari",
        [
          "Bugun kompaniya ishlab chiqarishni takomillashtirish, dunyo zargarlik tendensiyalarini oʻrganish va yangi kolleksiyalar yaratishda davom etmoqda.",
          "Oʻzgarmas maqsadimiz — insonga quvonch ulashadigan, uning oʻziga xosligini taʼkidlaydigan va koʻp yillar davomida oʻz qadrini saqlaydigan taqinchoqlar yaratish."
        ]
      ],
      [
        "Hayotingizdagi eng muhim lahzalar uchun yaratilgan",
        [
          "Biz uchun oltin shunchaki qimmatbaho metall emas. U tuygʻularni, xotiralarni va butun avlodlarning tarixini asrab qolishga qodir.",
          "Ilk sovgʻalar, muhabbat izhorlari, oilaviy bayramlar va faxrlanishga arzigulik yutuqlar — biz ana shunday unutilmas lahzalar uchun taqinchoqlar yaratamiz.",
          "Har bir taqinchoq yangi bir tarixning boshlanishiga aylanishi mumkin. Biz esa ushbu tarixning bir qismi boʻlishdan mamnunmiz."
        ]
      ]
    ],
    "documents": "Kompaniya hujjatlari",
    "registration": "Yuridik shaxsni roʻyxatdan oʻtkazish guvohnomasi",
    "trademark": "Tovar belgisi guvohnomasi",
    "retailNotice": "Zargarlik buyumlarini chakana savdo qilish (internet-doʻkon) haqida xabarnoma",
    "productionNotice": "Zargarlik buyumlarini ishlab chiqarish haqida xabarnoma",
    "ctaTitle": "Oʻz tarixingiz uchun taqinchoq toping",
    "ctaText": "SOFIZAR kolleksiyalari bilan tanishing yoki biz bilan bogʻlaning."
  }
};
  extend(Object.fromEntries(Object.entries(copy).map(([lang, text]) => [lang, {
    abKicker: "SOFIZAR", abTitle: text.title, abLead: text.lead,
    abDocuments: text.documents, abRegistration: text.registration, abTrademark: text.trademark,
    abRetailNotice: text.retailNotice, abProductionNotice: text.productionNotice,
    abCta: text.ctaTitle, abCtaText: text.ctaText,
  }])));
  const paragraphs = (items) => items.map(text => `<p>${esc(text)}</p>`).join("");
  let renderedLanguage;
  onChange(() => {
    if (renderedLanguage === state.lang) return;
    const text = copy[state.lang];
    document.title = text.title + " — SOFIZAR";
    // год со словом «год» на выбранном языке: 2000-yil / 2000 год / Year 2000
    const yearLabel = (y) => ({ uz: `${y}-yil`, ru: `${y} год`, en: `Year ${y}` })[state.lang] || y;
    $("meta[name=description]").content = text.summary[0];
    $("#aboutStory", root).innerHTML = `
      <section class="wrap section about-lead"><h2>${esc(text.introTitle)}</h2><div class="about-prose">${paragraphs(text.summary)}</div></section>
      <section class="wrap section about-history">
        <div class="about-section-head"><h2>${esc(text.historyTitle)}</h2><div class="about-prose">${paragraphs(text.historyIntro)}</div></div>
        <ol class="about-timeline">${text.timeline.map(([year, title, body]) => `<li><time datetime="${year}">${yearLabel(year)}</time><h3>${esc(title)}</h3><p>${esc(body)}</p></li>`).join("")}</ol>
        <p class="about-history-outro">${esc(text.historyOutro)}</p>
      </section>
      ${text.chapters.map(([title, body], index) => `<section class="wrap section about-chapter"><div class="about-chapter-heading"><span class="hero-kicker" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><h2>${esc(title)}</h2></div><div class="about-prose">${paragraphs(body)}</div></section>`).join("")}`;
    renderedLanguage = state.lang;
  });
})();
