/* ═══════════ Мини-CMS: общее хранилище сайта и админ-панели ═══════════
   Демо-режим на localStorage. На проде заменяется на REST API той же формы.
   Врачи и отзывы — реальные, собраны из 2ГИС и ВК клиники (июль 2026). */
const ChestomDB = (() => {
  const KEY = "chestom_db_v3";
  /* structuredClone не поддерживается в Safari < 15.4 и Chrome < 98 */
  const deepCopy = (o) => JSON.parse(JSON.stringify(o));

  const SEED = {
    prices: {
      exam:        "600 ₽",
      caries:      "4 000–4 500 ₽",
      pulpitis:    "11 500–28 100 ₽",
      hygiene:     "4 900 ₽",
      restore:     "3 500 ₽",
      prosthetics: "10 440 ₽",
      extraction:  "2 500 ₽",
      promoHygiene:"6 990 ₽",
      promoCrown:  "24 500 ₽"
    },

    /* ── КОМАНДА (7 человек, состав на август 2026)
       Фото: студийные портреты, обработаны нейросетью (цветокоррекция
       и единая форма) — об этом сказано в подписи к разделу. ── */
    doctors: [
      {
        id: "ramdun",
        name: "Мохамад Рамдун",
        fullName: "Рамдун Мохамад Дуредович",
        role: "Главный врач · стоматолог-терапевт, ортопед",
        desc: "Терапевтическая и ортопедическая стоматология. Проводит очную диагностику, составляет поэтапный план лечения и оценивает клинические возможности сохранения зуба.",
        photo: "team/ramdun.jpg",
        hue: 190
      },
      {
        id: "starikov",
        name: "Александр Стариков",
        fullName: "Стариков Александр Дмитриевич",
        role: "Врач стоматолог-хирург",
        desc: "Хирургическая стоматология и удаление зубов различной сложности. Проводит диагностику и подбирает тактику лечения по медицинским показаниям.",
        photo: "team/starikov.jpg",
        hue: 205
      },
      {
        id: "lev",
        name: "Лев Старцев",
        fullName: "Старцев Лев Сергеевич",
        role: "Врач стоматолог-хирург",
        desc: "Удаление зубов и хирургическая подготовка полости рта. Работает спокойно и без спешки — важно, если визит к стоматологу даётся тяжело.",
        photo: "team/lev.jpg",
        hue: 225
      },
      {
        id: "polina",
        name: "Полина Конева",
        fullName: "Конева Полина Олеговна",
        role: "Гигиенист",
        desc: "Профессиональная гигиена, снятие налёта и зубного камня, подбор домашнего ухода. Покажет, как чистить зубы именно вам.",
        photo: "team/polina.jpg",
        hue: 170
      },
      {
        id: "kiryazov",
        name: "Вадим Кирязов",
        fullName: "Кирязов Вадим Денисович",
        role: "Ассистент стоматолога",
        desc: "Готовит кабинет и инструменты, ассистирует на приёме. Следит за тем, чтобы всё было стерильно и под рукой у врача.",
        photo: "team/kiryazov.jpg",
        hue: 185
      },
      {
        id: "syutkin",
        name: "Данил Сюткин",
        fullName: "Сюткин Данил Олегович",
        role: "Ассистент стоматолога",
        desc: "Ассистирует врачу во время лечения, отвечает за стерилизацию инструментов и подготовку материалов.",
        photo: "team/syutkin.jpg",
        hue: 200
      },
      {
        id: "anna",
        name: "Анна Павлюсенко",
        fullName: "Павлюсенко Анна Петровна",
        role: "Администратор",
        desc: "Ответит на вопросы, подберёт удобное время приёма и заранее напомнит о визите.",
        photo: "team/anna.jpg",
        hue: 150
      }
    ],

    /* ── ОТЗЫВЫ (выдержки с независимой площадки 2ГИС без обещаний результата лечения) ── */
    reviews: [
      { id: "r1",  doctorId: "ramdun",   author: "Елена П.",         source: "2ГИС", date: "2025-06-19", text: "Очень корректный и аккуратный врач. Уютная обстановка, внимательный администратор." },
      { id: "r2",  doctorId: "ramdun",   author: "Ирина Кашина",     source: "2ГИС", date: "2025-02-26", text: "Деликатно, аккуратно и ответственно относится к пациенту." },
      { id: "r10", doctorId: null,       author: "Ксюша Борисова",   source: "2ГИС", date: "2026-07-08", text: "Цены демократичные, врачи внимательные. Клиника заметно выросла за последние 2–3 года." }
    ],

    /* ── АККАУНТЫ (демо-авторизация; пароли — SHA-256) ── */
    accounts: [
      {
        id: "acc-admin",
        login: "admin",
        name: "Анна Павлюсенко",
        role: "admin",
        doctorId: null,
        /* пароль по умолчанию: chestom2026 — смените в админке! */
        pass: "9247becfcc913e3b75c4cf0aabbddf82a8fdda4399eca98b001b5bd51e3fd323"
      }
    ],

    /* ── БОКОВЫЕ БАННЕРЫ (управляются из админки) ── */
    banners: {
      left:  { on: true, badge: "Прайс",     title: "План до лечения", text: "Ориентировочный прайс и предварительный расчёт", url: "#services", cta: "Смотреть цены" },
      right: { on: true, badge: "Запись",    title: "Острая боль?",    text: "Подберём ближайшее свободное время по телефону", url: "tel:+79991152419", cta: "Позвонить" }
    },

    /* ── УСЛУГИ И ЦЕНЫ (раздел на главной, управляется из админки) ──
       Цена карточки живёт в общем прайсе prices[priceKey] — им же
       пользуются калькулятор и страницы услуг. i18n — ключ перевода
       из словаря сайта: пока текст не правили, английская и арабская
       версии берут перевод оттуда; после правки — из en/ar карточки
       (или показывают русский текст). */
    services: {
      head: {
        tag: "Услуги и цены",
        title: "Прозрачный прайс.\nСтоимость согласовывается до приёма",
        sub: "Ориентировочные цены по прайсу клиники (не являются публичной офертой). Точная стоимость определяется после очного осмотра.",
        i18n: true
      },
      band: {
        on: true,
        image: "svc/konsultatsiya.jpg", imageSm: "svc/konsultatsiya-sm.jpg",
        alt: "Мохамад Рамдун осматривает пациентку в защитных очках в кабинете клиники",
        title: "Осмотр — с объяснением каждого этапа",
        text: "Врач показывает состояние зубов и согласовывает план и смету до начала лечения.",
        i18n: "band.priem"
      },
      items: [
        { id: "s1", on: true, icon: "i-exam", priceKey: "exam", from: false, i18n: "svc.1",
          title: "Приём и консультация", text: "Очный осмотр врача-стоматолога, фотопротокол, план лечения и предварительный расчёт.",
          service: "Консультация", page: "konsultatsiya.html",
          video: "svc/anim/konsultatsiya.mp4?v=20260923o", poster: "svc/anim/konsultatsiya.jpg?v=20260923o" },
        { id: "s2", on: true, icon: "i-tooth", priceKey: "caries", from: false, i18n: "svc.2",
          title: "Лечение кариеса", text: "Терапевтическое лечение с применением местной анестезии и фотопротокола. Глубокий кариес — ориентировочно 4 500 ₽.",
          service: "Лечение кариеса", page: "lechenie-kariesa.html",
          video: "svc/anim/karies.mp4?v=20260924d", poster: "svc/anim/karies.jpg?v=20260924d", vtt: "svc/anim/karies.vtt?v=20261216b" },
        { id: "s3", on: true, icon: "i-shine", priceKey: "hygiene", from: false, i18n: "svc.3",
          title: "Профессиональная гигиена", text: "Ультразвуковое снятие камня, воздушно-абразивная очистка (Air-Flow) и реминерализующая терапия.",
          service: "Профгигиена", page: "profgigiena.html",
          video: "svc/anim/gigiena.mp4?v=20260923o", poster: "svc/anim/gigiena.jpg?v=20260923o" },
        { id: "s4", on: true, icon: "i-restore", priceKey: "restore", from: true, i18n: "svc.4",
          title: "Эстетическая реставрация", text: "Восстановление анатомической формы и оттенка зубов композитными материалами по показаниям.",
          service: "Реставрация", page: "restavratsiya.html",
          video: "svc/anim/restavratsiya.mp4?v=20260923r", poster: "svc/anim/restavratsiya.jpg?v=20260923r", vtt: "svc/anim/restavratsiya.vtt?v=20261216b" },
        { id: "s5", on: true, icon: "i-crown", priceKey: "prosthetics", from: true, i18n: "svc.5",
          title: "Протезирование", text: "Коронка цельнолитая — от 10 440 ₽, съёмный протез (7+ зубов) — от 26 025 ₽ (по прайсу клиники).",
          service: "Протезирование", page: "protezirovanie.html",
          video: "svc/anim/protezirovanie.mp4?v=20260923o", poster: "svc/anim/protezirovanie.jpg?v=20260923o" },
        { id: "s6", on: true, icon: "i-extract", priceKey: "extraction", from: true, i18n: "svc.6",
          title: "Удаление зубов", text: "Хирургическое удаление по показаниям с применением анестезии. При острой боли подберём ближайшее время приёма.",
          service: "Удаление зуба", page: "udalenie-zubov.html",
          video: "svc/anim/udalenie.mp4?v=20260923r", poster: "svc/anim/udalenie.jpg?v=20260923r", vtt: "svc/anim/udalenie.vtt?v=20261216b" }
      ]
    },

    /* ── АКЦИИ (раздел «Специальные предложения», управляется из админки) ── */
    promos: {
      note: "Условия и сроки специальных предложений уточняйте по телефону +7 999 115-24-19. Скидки не суммируются. Не является публичной офертой. Имеются противопоказания. Необходима консультация специалиста.",
      items: [
        {
          id: "p1", on: true, till: "2026-08-31", accent: false, icon: "i-promo-hygiene",
          image: "svc/profgigiena-xs.jpg",
          title: "Профгигиена 1+1",
          text: "Профессиональная гигиена для двоих — приходите вместе.",
          oldPrice: "9 800 ₽", price: "6 990 ₽",
          en: { title: "Hygiene 1+1", text: "Professional hygiene for two — come together." },
          ar: { title: "تنظيف ١+١", text: "تنظيف احترافي لشخصين — تعالوا معاً." }
        },
        {
          id: "p2", on: true, till: "2026-08-31", accent: true, icon: "i-promo-percent",
          image: "svc/karies-xs.jpg",
          title: "−15% на лечение кариеса",
          text: "При прохождении профессиональной гигиены.",
          oldPrice: "", price: "−15%",
          en: { title: "−15% on caries treatment", text: "When you complete professional hygiene." },
          ar: { title: "−١٥٪ على علاج التسوس", text: "عند إتمام التنظيف الاحترافي." }
        },
        {
          id: "p3", on: true, till: "2026-08-31", accent: false, icon: "i-promo-crown",
          image: "svc/protezirovanie-xs.jpg",
          title: "Циркониевая коронка",
          text: "По условиям действующего специального предложения.",
          oldPrice: "", price: "24 500 ₽",
          en: { title: "Zirconia crown, all-inclusive", text: "Full price with work and materials included." },
          ar: { title: "تاج زركونيا شامل", text: "السعر الكامل شامل العمل والمواد." }
        }
      ]
    },

    /* ── НОВОСТИ / БЛОГ ── */
    news: [
      {
        id: "n3",
        date: "2026-11-09",
        authorId: null,
        author: "Честная стоматология",
        role: "Новости клиники",
        tag: "Лицензия",
        title: "Обновлены сведения в реестре медицинских лицензий",
        text: "Приказом Министерства здравоохранения Пермского края № **34-11-01-1626-л** от **09.11.2026** внесены изменения в лицензию № **Л041-01167-59/00383596**.\n\nПеречень направлений включает:\n\n- сестринское дело\n- стоматологию общей практики\n- стоматологию терапевтическую, ортопедическую и хирургическую\n\nКопии выписки и уведомления опубликованы в разделе «Сведения о медицинской организации» внизу страницы."
      },
      {
        id: "n2",
        date: "2026-07-03",
        authorId: "ramdun",
        author: "Мохамад Рамдун",
        role: "Блог врача",
        tag: "Из практики",
        title: "Зачем мы делаем фотопротокол на приёме",
        text: "Фотопротокол помогает врачу и пациенту наглядно обсудить клиническую картину.\n\nНа очном осмотре мы разбираем:\n\n- какие участки требуют лечения по медицинским показаниям\n- за чем достаточно наблюдать в динамике\n- какие варианты лечения подходят в конкретном случае\n\n*Имеются противопоказания. Необходима консультация специалиста.*"
      },
      {
        id: "n1",
        date: "2026-06-24",
        authorId: null,
        author: "Честная стоматология",
        role: "Новости клиники",
        tag: "Профилактика",
        title: "Зачем нужна регулярная профессиональная гигиена",
        text: "Ультразвуковое удаление зубного камня, воздушно-абразивная очистка (**Air-Flow**) и реминерализующая терапия применяются для профилактики заболеваний полости рта.\n\nРекомендуемую периодичность процедур определяет врач-стоматолог на очном осмотре с учётом индивидуальных особенностей. *Имеются противопоказания. Необходима консультация специалиста.*"
      }
    ]
  };

  /* Акции: если в базе их ещё нет — берём встроенные, подставив цены,
     которые раньше правились на вкладке «Цены» (promoHygiene/promoCrown). */
  const normPromos = (p, prices) => {
    if (p && Array.isArray(p.items)) return { note: p.note != null ? p.note : SEED.promos.note, items: p.items };
    const out = deepCopy(SEED.promos);
    if (prices) {
      if (prices.promoHygiene) out.items[0].price = prices.promoHygiene;
      if (prices.promoCrown) out.items[2].price = prices.promoCrown;
    }
    return out;
  };

  /* Услуги: берём из базы, недостающие части — из встроенных */
  const normServices = (v) => {
    if (!v || !Array.isArray(v.items)) return deepCopy(SEED.services);
    return {
      head: { ...SEED.services.head, ...(v.head || {}) },
      band: { ...SEED.services.band, ...(v.band || {}) },
      items: v.items
    };
  };

  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return deepCopy(SEED);
      const db = JSON.parse(raw);
      return {
        prices:  { ...SEED.prices, ...db.prices },
        doctors: Array.isArray(db.doctors) && db.doctors.length ? db.doctors : deepCopy(SEED.doctors),
        reviews: Array.isArray(db.reviews) && db.reviews.length ? db.reviews : deepCopy(SEED.reviews),
        news:    Array.isArray(db.news) ? db.news : deepCopy(SEED.news),
        accounts: Array.isArray(db.accounts) && db.accounts.length ? db.accounts : deepCopy(SEED.accounts),
        promos:  normPromos(db.promos, db.prices),
        services: normServices(db.services),
        banners: {
          left:  { ...SEED.banners.left,  ...(db.banners && db.banners.left) },
          right: { ...SEED.banners.right, ...(db.banners && db.banners.right) }
        }
      };
    } catch (e) { return deepCopy(SEED); }
  };

  const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));
  const reset = () => localStorage.removeItem(KEY);
  const hasLocal = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };

  /* опубликованный db.json (из репозитория) — базовый слой под локальными правками:
     пустые разделы в файле означают «использовать встроенные данные» */
  const mergeRemote = (db, remote) => ({
    prices:  { ...db.prices, ...(remote.prices || {}) },
    doctors: Array.isArray(remote.doctors) && remote.doctors.length ? remote.doctors : db.doctors,
    reviews: Array.isArray(remote.reviews) && remote.reviews.length ? remote.reviews : db.reviews,
    news:    Array.isArray(remote.news) && remote.news.length ? remote.news : db.news,
    accounts: db.accounts, /* аккаунты никогда не публикуются в db.json */
    promos:  remote.promos && Array.isArray(remote.promos.items) ? normPromos(remote.promos) : db.promos,
    services: remote.services && Array.isArray(remote.services.items) ? normServices(remote.services) : db.services,
    banners: {
      left:  { ...db.banners.left,  ...(remote.banners && remote.banners.left) },
      right: { ...db.banners.right, ...(remote.banners && remote.banners.right) }
    }
  });

  /* акция видна на сайте: включена и срок не вышел (включительно) */
  const promoActive = (p, today) => {
    if (!p || !p.on) return false;
    if (!p.till) return true;
    const d = today || new Date();
    const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return p.till >= iso;
  };

  /* Цена акции: если привязана к позиции прайса — берём оттуда, иначе
     свободный текст. Так цена правится в одном месте, а акция, карточка
     услуги и калькулятор показывают одно и то же. */
  const promoPrice = (db, p) => (p && p.priceKey && db.prices[p.priceKey]) || (p && p.price) || "";

  const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const doctorById = (db, id) => db.doctors.find((d) => d.id === id) || null;
  const reviewsFor = (db, id) => db.reviews.filter((r) => r.doctorId === id);
  const postsFor = (db, id) => db.news.filter((n) => n.authorId === id);

  return { load, save, reset, hasLocal, mergeRemote, deepCopy, initials, doctorById, reviewsFor, postsFor, promoActive, promoPrice, SEED };
})();
