// Nilufar Shoes — Telegram Mini App
(() => {
  'use strict';

  /* ---------- Telegram ---------- */
  const tg = window.Telegram ? window.Telegram.WebApp : null;
  const IN_TG = !!(tg && tg.platform && tg.platform !== 'unknown');
  const tgv = (v) => IN_TG && typeof tg.isVersionAtLeast === 'function' && tg.isVersionAtLeast(v);
  const tgUser = IN_TG && tg.initDataUnsafe ? tg.initDataUnsafe.user : null;

  const CFG = Object.assign({ catalogUrl: 'catalog.json', apiUrl: '', shareUrl: '', botUsername: '' }, window.SHOP_CONFIG || {});
  const KEYS = {
    cart: 'nilufar.cart.v1',
    customer: 'nilufar.customer.v1',
    favs: 'nilufar.favs.v1',
    viewed: 'nilufar.viewed.v1',
    orders: 'nilufar.orders.v1',
    settings: 'nilufar.settings.v1',
  };
  const MAX_QTY = 10;
  const MAX_LINES = 30;
  const MAX_VIEWED = 12;
  const MAX_ORDERS = 20;
  const LANGS = { uz: 'O‘zbekcha', ru: 'Русский', en: 'English' };
  const LOCALES = { uz: 'uz-Latn-UZ', ru: 'ru-RU', en: 'en-GB' };
  const TABS = ['home', 'catalog', 'favorites', 'cart', 'profile'];
  const VIEWS = [...TABS, 'list', 'search', 'product', 'checkout', 'orders', 'success'];
  const GROUPED = new Set(['profile', 'checkout', 'orders']);
  const NO_TABBAR = new Set(['product', 'checkout', 'success']);
  const WITH_TO_TOP = new Set(['home', 'catalog', 'favorites', 'list', 'search']);
  const SHAPES = ['sneaker', 'heel', 'boot', 'flat'];

  /* ---------- Yordamchilar ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NBSP = ' ';
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  const money = (n) => num(n) + NBSP + t('currency');
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const arr = (v) => (Array.isArray(v) ? v : []);
  // o', o‘, oʻ va h.k. qidiruvda bir xil hisoblanadi
  const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[‘’ʻʼ`´']/g, "'").replace(/[«»"“”]/g, '');

  const store = {
    get(key, fallback) {
      try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* xotira yopiq */ }
    },
  };

  function haptic(kind) {
    if (!tgv('6.1') || !tg.HapticFeedback) return;
    try {
      if (kind === 'select') tg.HapticFeedback.selectionChanged();
      else if (kind === 'tap') tg.HapticFeedback.impactOccurred('light');
      else tg.HapticFeedback.notificationOccurred(kind); // success | error | warning
    } catch (e) { /* eski versiya */ }
  }

  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }

  /* ---------- Til ---------- */
  const settings = Object.assign({ lang: '', theme: 'auto' }, store.get(KEYS.settings, {}));
  const saveSettings = () => store.set(KEYS.settings, settings);
  const DICT = window.I18N || {};

  function detectLang() {
    const code = String((tgUser && tgUser.language_code) || navigator.language || '').slice(0, 2).toLowerCase();
    return code === 'ru' ? 'ru' : 'uz';
  }
  let lang = LANGS[settings.lang] ? settings.lang : detectLang();

  function t(key, params) {
    let s = DICT[lang] && DICT[lang][key];
    if (s == null) s = DICT.uz && DICT.uz[key];
    if (s == null) return key;
    if (typeof s === 'function') return s(params || {});
    return params ? s.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? params[k] : m)) : s;
  }
  // catalog.json: "name" — o'zbekcha, "name_ru", "name_en" — tarjimalar (bo'lmasa o'zbekchasi ko'rinadi)
  const loc = (obj, field) => (obj && ((lang !== 'uz' && obj[field + '_' + lang]) || obj[field])) || '';

  function applyI18n() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  }

  /* ---------- Belgilar ---------- */
  const svg = (body, sw = 1.8, cls = 'i') =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICON = {
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'),
    heart: svg('<path d="M12 20.5S3.5 15.6 3.5 9.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.6c0 6-8.5 10.9-8.5 10.9Z"/>'),
    share: svg('<path d="M12 15V4M8 8l4-4 4 4M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12"/>'),
    truck: svg('<path d="M3 6.5h11v10H3zM14 10h3.8l3.2 3.4v3.1h-7"/><circle cx="7" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>'),
    chev: svg('<path d="m9 6 6 6-6 6"/>', 2),
    rowChev: svg('<path d="m9 6 6 6-6 6"/>', 2, 'i chev'),
    back: svg('<path d="M15 5l-7 7 7 7"/>', 2),
    arrow: svg('<path d="M7 17 17 7M9 7h8v8"/>', 2.2),
    trash: svg('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 2),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2.4),
    chat: svg('<path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8l-3 2.5Z"/>'),
    pin: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>'),
    globe: svg('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.3 3.3 5 3.3 8s-1.1 5.7-3.3 8c-2.2-2.3-3.3-5-3.3-8S9.8 6.3 12 4Z"/>'),
    moon: svg('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>'),
    box: svg('<path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
    ruler: svg('<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M10.5 8v4M14 8v3M17.5 8v4"/>'),
    info: svg('<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>'),
    card: svg('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>'),
    clock: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),
    phone: svg('<path d="M6.5 4h3l1.5 4-2 1.2a10 10 0 0 0 5.8 5.8L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z"/>'),
    tag: svg('<path d="M3.5 12.5V5A1.5 1.5 0 0 1 5 3.5h7.5l8 8-9 9-8-8Z"/><circle cx="8" cy="8" r="1.5"/>'),
    spark: svg('<path d="M12 3.5c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5-.7-4.6-2.9-6.8-7.5-7.5 4.6-.7 6.8-2.9 7.5-7.5Z"/><path d="M19 3.5v3M17.5 5h3"/>'),
    bag: svg('<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'),
  };
  const LOGO = '<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">'
    + '<path class="brand-pad" d="M16 23 L20.45 17.36 A13 6 0 1 0 25.19 18.76 Z"/>'
    + '<path class="brand-petal-side" d="M16 21 C11 20.5 7.5 17 6.5 12.5 C10.5 13.5 14 16 16 21 Z"/>'
    + '<path class="brand-petal-side" d="M16 21 C21 20.5 24.5 17 25.5 12.5 C21.5 13.5 18 16 16 21 Z"/>'
    + '<path class="brand-petal" d="M16 21 C12.5 17 12.5 11 16 5.5 C19.5 11 19.5 17 16 21 Z"/>'
    + '</svg>';

  /* ---------- Holat ---------- */
  const state = {
    shop: {},
    categories: [],
    products: [],
    byId: new Map(),
    ready: false,
    cart: arr(store.get(KEYS.cart, [])),        // [{ key, id, size, color, qty, sel }]
    favs: arr(store.get(KEYS.favs, [])),        // [id]
    viewed: arr(store.get(KEYS.viewed, [])),    // [id], oxirgisi birinchi
    orders: arr(store.get(KEYS.orders, [])),    // [{ id, at, total, items }]
    stack: [{ v: 'home', p: {} }],              // sahifalar zanjiri
    tabY: {},
    segment: null,
    sort: 'popular',
    query: '',
    sheet: null,
    sending: false,
    lastOrder: null,
    homeBuilt: false,
  };

  const cur = () => state.stack[state.stack.length - 1];
  const rootTab = () => state.stack[0].v;

  /* ---------- Mahsulotlar ---------- */
  const pName = (p) => loc(p, 'name');
  const cName = (c) => loc(c, 'name');
  const typeName = (shape) => t('type_' + shape);
  const discount = (p) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);
  const isFav = (id) => state.favs.includes(id);
  const segments = () => state.categories;
  const deliveryDays = () => (state.shop.deliveryDays ? t('days', { n: state.shop.deliveryDays }) : '');

  function inCategory(p, cat) {
    if (!cat || cat === 'all') return true;
    if (cat === 'sale') return !!p.oldPrice;
    return (p.categories || []).includes(cat);
  }

  function filterProducts(f = {}) {
    let list = f.flag === 'viewed' ? state.viewed.map((id) => state.byId.get(id)).filter(Boolean) : state.products;
    if (f.cat) list = list.filter((p) => inCategory(p, f.cat));
    if (f.shape) list = list.filter((p) => p.shape === f.shape);
    if (f.flag === 'new') list = list.filter((p) => p.isNew);
    if (f.flag === 'sale') list = list.filter((p) => p.oldPrice);
    if (f.flag === 'hit') list = list.filter((p) => p.hit);
    return list;
  }

  function sortProducts(list, sort) {
    const a = list.slice();
    if (sort === 'cheap') a.sort((x, y) => x.price - y.price);
    else if (sort === 'expensive') a.sort((x, y) => y.price - x.price);
    else a.sort((x, y) => (y.hit ? 1 : 0) - (x.hit ? 1 : 0));
    return a;
  }

  /* ---------- Savat ---------- */
  const saveCart = () => store.set(KEYS.cart, state.cart);
  const isSel = (l) => l.sel !== false;
  const selLines = () => state.cart.filter(isSel);
  const lineSum = (l) => ((state.byId.get(l.id) || {}).price || 0) * l.qty;
  const cartCount = () => state.cart.reduce((s, l) => s + l.qty, 0);
  const selCount = () => selLines().reduce((s, l) => s + l.qty, 0);
  const selSubtotal = () => selLines().reduce((s, l) => s + lineSum(l), 0);

  function deliveryFee(method) {
    if (method === 'pickup') return 0;
    const free = Number(state.shop.freeDeliveryFrom) || 0;
    if (free && selSubtotal() >= free) return 0;
    return Number(state.shop.deliveryFee) || 0;
  }

  function lineMeta(l, p) {
    const c = p.colors[l.color];
    return t('size_value', { size: l.size }) + (cName(c) ? ', ' + cName(c).toLowerCase() : '');
  }

  /* ---------- Mavzu: kunduzgi / tungi ---------- */
  function isDark() {
    if (settings.theme === 'dark') return true;
    if (settings.theme === 'light') return false;
    return IN_TG ? tg.colorScheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyTheme() {
    document.documentElement.dataset.theme = isDark() ? 'dark' : 'light';
    const sw = $('#theme-switch');
    if (sw) sw.checked = isDark();
    paintTelegram(true);
  }

  // Telegram sarlavhasi va pastki qismi sahifa rangiga mos bo'lsin
  let lastPaint = '';
  function paintTelegram(force) {
    if (!IN_TG) return;
    const top = cssVar(GROUPED.has(cur().v) ? '--grouped' : '--bg');
    const bottom = cssVar('--bg');
    if (!force && lastPaint === top + bottom) return;
    lastPaint = top + bottom;
    try { tgv('6.9') ? tg.setHeaderColor(top) : tg.setHeaderColor('bg_color'); } catch (e) {}
    try { if (tgv('6.1')) tg.setBackgroundColor(top); } catch (e) {}
    try { if (tgv('7.10')) tg.setBottomBarColor(bottom); } catch (e) {}
  }

  /* ---------- Katalogni yuklash ---------- */
  async function loadCatalog() {
    const res = await fetch(CFG.catalogUrl, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    state.shop = data.shop || {};
    state.products = (data.products || []).map((p) => ({
      ...p,
      colors: p.colors && p.colors.length ? p.colors : [{ name: '', hex: '#8A8F8C' }],
      sizes: p.sizes || [],
      soldOut: p.soldOut || [],
    }));
    state.byId = new Map(state.products.map((p) => [p.id, p]));
    // Faqat mahsuloti bor bo'limlar
    state.categories = (data.categories || []).filter((c) =>
      c.id !== 'all' && c.id !== 'sale' && state.products.some((p) => inCategory(p, c.id)));
    // Sotuvdan olingan yoki tugagan mahsulotlarni savatdan chiqaramiz
    state.cart = state.cart.filter((l) => {
      const p = l && state.byId.get(l.id);
      return !!p && p.sizes.includes(l.size) && !p.soldOut.includes(l.size) && !!p.colors[l.color] && l.qty >= 1;
    });
    state.favs = state.favs.filter((id) => state.byId.has(id));
    state.viewed = state.viewed.filter((id) => state.byId.has(id));
    saveCart();
    state.ready = true;
  }

  /* ---------- Umumiy bo'laklar ---------- */
  function favBtn(id, cls = 'fav') {
    return `<button class="${cls}" type="button" data-fav="${esc(id)}" aria-pressed="${isFav(id)}" aria-label="${esc(t('fav_add'))}">${ICON.heart}</button>`;
  }

  function tagHTML(p) {
    if (p.oldPrice) return `<span class="tag">−${discount(p)}%</span>`;
    if (p.isNew) return `<span class="tag new">${esc(t('tag_new'))}</span>`;
    return '';
  }

  function cardHTML(p) {
    const days = deliveryDays();
    return `<article class="card">
      <div class="card-media">${ShoeArt.stage(p, 0)}${tagHTML(p)}</div>
      <p class="card-price">${money(p.price)}${p.oldPrice ? ` <s>${money(p.oldPrice)}</s>` : ''}</p>
      <p class="card-name">${esc(pName(p))}</p>
      ${days ? `<p class="card-meta">${ICON.truck}${esc(days)}</p>` : ''}
      <button class="card-hit" type="button" data-open="${esc(p.id)}" aria-label="${esc(pName(p))}, ${money(p.price)}"></button>
      ${favBtn(p.id)}
    </article>`;
  }

  const gridHTML = (list) => `<div class="grid">${list.map(cardHTML).join('')}</div>`;
  const railHTML = (list) => `<div class="rail">${list.map(cardHTML).join('')}</div>`;

  function secHead(title, more) {
    return `<div class="sec-head"><h2>${esc(title)}</h2>${more ? `<button class="pill" type="button" ${more}>${esc(t('see_all'))}${ICON.chev}</button>` : ''}</div>`;
  }

  function backHead(title, extra = '') {
    return `<header class="view-head">
      <button class="back" type="button" data-back aria-label="${esc(t('back'))}">${ICON.back}</button>
      <h1>${esc(title)}</h1>${extra}
    </header>`;
  }

  function emptyHTML(icon, title, text, button = '') {
    return `<div class="empty"><div class="empty-art">${icon}</div><h2>${esc(title)}</h2><p>${esc(text)}</p>${button}</div>`;
  }

  const toCatalogBtn = (label = t('to_catalog')) => `<button class="btn" type="button" data-tab="catalog">${esc(label)}</button>`;

  function typePills(shapes) {
    return `<div class="types">${shapes.map((sh) => {
      const rep = state.products.find((p) => p.shape === sh);
      return `<button class="type-pill" type="button" data-list="shape:${sh}"><span class="thumb">${ShoeArt.stage(rep, 0)}</span>${esc(typeName(sh))}</button>`;
    }).join('')}</div>`;
  }

  const shapesIn = (list) => SHAPES.filter((sh) => list.some((p) => p.shape === sh));

  /* ---------- Bosh sahifa ---------- */
  function buildHome() {
    const s = state.shop;
    const P = state.products;
    const sale = P.filter((p) => p.oldPrice);
    const news = P.filter((p) => p.isNew);
    const boots = P.filter((p) => p.shape === 'boot');
    const hits = P.filter((p) => p.hit);
    const month = new Date().getMonth();

    const stories = [
      news.length && { cls: 's-lime', icon: ICON.spark, label: t('story_new'), act: 'data-list="flag:new"' },
      { cls: 's-dark', icon: ICON.ruler, label: t('story_size'), act: 'data-sheet="size"' },
      { cls: 's-soft', icon: ICON.truck, label: t('story_delivery'), act: 'data-sheet="delivery"' },
      sale.length && { cls: 's-pink', icon: ICON.tag, label: t('story_sale'), act: 'data-list="flag:sale"' },
    ].filter(Boolean);

    const banners = [];
    if (sale.length) {
      banners.push({ cls: 'b-pink', title: t('banner_sale_title', { n: Math.max(...sale.map(discount)) }), text: t('banner_sale_text'), act: 'data-list="flag:sale"', art: sale[0] });
    }
    if (boots.length && (month >= 9 || month <= 2)) { // oktyabr–mart
      banners.push({ cls: 'b-dark', title: t('banner_winter_title'), text: t('banner_winter_text', { price: money(Math.min(...boots.map((p) => p.price))) }), act: 'data-list="shape:boot"', art: boots[0] });
    }
    if (news.length) {
      banners.push({ cls: 'b-lime', title: t('banner_new_title'), text: t('banner_new_text'), act: 'data-list="flag:new"', art: news[news.length - 1] });
    }

    const fee = Number(s.deliveryFee) || 0;
    const free = Number(s.freeDeliveryFrom) || 0;
    const delivery = !fee
      ? [t('card_free_title'), t('card_free_always')]
      : free ? [t('card_free_title'), t('card_free_text', { sum: money(free) })] : [t('card_delivery_title'), money(fee)];

    const shapes = shapesIn(P);

    $('#view-home').innerHTML = `
      <header class="home-head">${LOGO}<span class="brand-name">${esc(s.name || 'Nilufar Shoes')}</span></header>
      <button class="search-bar" type="button" data-go="search">${ICON.search}<span>${esc(t('search_placeholder'))}</span></button>

      <div class="rail stories">${stories.map((st) =>
        `<button class="story ${st.cls}" type="button" ${st.act}>${st.icon}<span>${esc(st.label)}</span></button>`).join('')}
      </div>

      ${banners.length ? `<div class="banners">
        <div class="banner-track" id="banner-track">${banners.map((b) => `
          <button class="banner ${b.cls}" type="button" ${b.act}>
            <span class="banner-title">${esc(b.title)}</span>
            <span class="banner-text">${esc(b.text)}</span>
            <span class="pill">${esc(t('banner_cta'))}${ICON.chev}</span>
            <span class="banner-art">${ShoeArt.stage(b.art, 0)}</span>
          </button>`).join('')}
        </div>
        ${banners.length > 1 ? `<div class="dots" id="banner-dots" aria-hidden="true">${banners.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
      </div>` : ''}

      <div class="promo">
        <button class="promo-card" type="button" data-sheet="delivery">${ICON.truck}<b>${esc(delivery[0])}</b><small>${esc(delivery[1])}</small></button>
        <button class="promo-card" type="button" data-action="support">${ICON.chat}<b>${esc(t('card_contact_title'))}</b><small>${esc(t('card_contact_text'))}</small></button>
        <button class="promo-card promo-big" type="button" data-tab="catalog"><b>${esc(t('card_shop_title'))}</b><span class="promo-arrow">${ICON.arrow}</span></button>
      </div>

      <section class="sec">
        ${secHead(t('sec_sections'), 'data-tab="catalog"')}
        <div class="rail">${segments().map((c) => {
          const rep = P.find((p) => inCategory(p, c.id));
          return `<button class="cat-tile" type="button" data-list="cat:${esc(c.id)}"><span class="cat-media">${ShoeArt.stage(rep, 0)}</span>${esc(loc(c, 'title'))}</button>`;
        }).join('')}</div>
      </section>

      <section class="sec">${secHead(t('sec_bestsellers'), hits.length ? 'data-list="flag:hit"' : 'data-list="flag:all"')}${railHTML((hits.length ? hits : P).slice(0, 8))}</section>
      ${shapes.length > 1 ? `<section class="sec">${secHead(t('sec_types'))}${typePills(shapes)}</section>` : ''}
      ${news.length ? `<section class="sec">${secHead(t('sec_new'), 'data-list="flag:new"')}${railHTML(news)}</section>` : ''}
      ${sale.length ? `<section class="sec">${secHead(t('sec_sale'), 'data-list="flag:sale"')}${railHTML(sale)}</section>` : ''}
      <section class="sec" id="home-viewed" hidden></section>
      <section class="sec">${secHead(t('sec_for_you'))}${gridHTML(sortProducts(P, 'popular'))}</section>`;

    state.homeBuilt = true;
    const track = $('#banner-track');
    if (track && $('#banner-dots')) track.addEventListener('scroll', onBannerScroll, { passive: true });
    refreshViewed();
  }

  function onBannerScroll(e) {
    const tr = e.currentTarget;
    const step = tr.clientWidth - 22; // banner kengligi + oraliq
    const i = Math.round(tr.scrollLeft / step);
    $$('#banner-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
  }

  function refreshViewed() {
    const el = $('#home-viewed');
    if (!el) return;
    const list = state.viewed.map((id) => state.byId.get(id)).filter(Boolean);
    el.hidden = !list.length;
    el.innerHTML = list.length ? secHead(t('sec_viewed'), 'data-list="flag:viewed"') + railHTML(list) : '';
  }

  /* ---------- Katalog ---------- */
  function sortChips() {
    return `<div class="chips" role="group">${['popular', 'cheap', 'expensive'].map((s) =>
      `<button class="chip" type="button" data-sort="${s}" aria-pressed="${state.sort === s}">${esc(t('sort_' + s))}</button>`).join('')}</div>`;
  }

  function renderCatalog() {
    const segs = segments();
    if (!segs.some((c) => c.id === state.segment)) state.segment = segs[0] ? segs[0].id : null;
    const list = sortProducts(filterProducts({ cat: state.segment }), state.sort);
    const shapes = shapesIn(list);

    $('#view-catalog').innerHTML = `
      <h1 class="page-title">${esc(t('tab_catalog'))}</h1>
      <button class="search-bar" type="button" data-go="search">${ICON.search}<span>${esc(t('search_placeholder'))}</span></button>
      ${segs.length > 1 ? `<div class="seg" role="tablist">${segs.map((c) =>
        `<button type="button" role="tab" data-seg="${esc(c.id)}" aria-selected="${c.id === state.segment}">${esc(loc(c, 'title'))}</button>`).join('')}</div>` : ''}
      ${shapes.length > 1 ? `<div class="type-tiles">${shapes.map((sh) => {
        const items = list.filter((p) => p.shape === sh);
        return `<button class="type-tile" type="button" data-list="cat:${esc(state.segment)},shape:${sh}">
          <b>${esc(typeName(sh))}</b><small>${esc(t('items_count', { n: items.length }))}</small>${ShoeArt.stage(items[0], 0)}
        </button>`;
      }).join('')}</div>` : ''}
      <section class="sec">
        <div class="sec-head"><h2>${esc(t('may_like'))}</h2><span class="count">${esc(t('items_count', { n: list.length }))}</span></div>
        ${sortChips()}
        ${gridHTML(list)}
      </section>`;
  }

  /* ---------- Ro'yxat (bo'lim, tur, chegirma...) ---------- */
  function parseFilter(str) {
    const f = {};
    String(str || '').split(',').forEach((part) => {
      const [k, v] = part.split(':');
      if (k && v) f[k] = v;
    });
    return f;
  }

  function filterTitle(f) {
    const flags = { new: 'sec_new', sale: 'sec_sale', hit: 'sec_bestsellers', viewed: 'sec_viewed', all: 'sec_all' };
    if (f.flag) return t(flags[f.flag] || 'sec_all');
    if (f.shape) return typeName(f.shape);
    const c = state.categories.find((x) => x.id === f.cat);
    return c ? loc(c, 'title') : t('sec_all');
  }

  function renderList(entry) {
    const f = entry.p;
    let list = filterProducts(f);
    const sortable = f.flag !== 'viewed' && list.length > 1;
    if (sortable) list = sortProducts(list, state.sort);
    $('#view-list').innerHTML = backHead(filterTitle(f), list.length ? `<span class="count">${esc(t('items_count', { n: list.length }))}</span>` : '')
      + (list.length
        ? (sortable ? sortChips() : '') + gridHTML(list)
        : emptyHTML(ICON.bag, t('empty_list_title'), t('empty_list_text'), toCatalogBtn()));
  }

  /* ---------- Qidiruv ---------- */
  function searchList(q) {
    const nq = norm(q.trim());
    if (!nq) return null;
    return state.products.filter((p) => {
      const cats = (p.categories || []).map((id) => state.categories.find((c) => c.id === id)).filter(Boolean);
      const hay = [
        p.name, p.name_ru, p.name_en,
        ...Object.keys(DICT).map((l) => DICT[l]['type_' + p.shape]),
        ...cats.flatMap((c) => [c.title, c.title_ru, c.title_en]),
      ].filter(Boolean).join(' ');
      return norm(hay).includes(nq);
    });
  }

  function renderSearchResults() {
    const q = state.query;
    const list = searchList(q);
    const el = $('#search-results');
    if (list === null) {
      el.innerHTML = `<p class="search-hint">${esc(t('search_hint'))}</p>${typePills(shapesIn(state.products))}`;
    } else if (!list.length) {
      el.innerHTML = emptyHTML(ICON.search, t('search_empty_title'), t('search_empty_text', { q: q.trim() }));
    } else {
      el.innerHTML = gridHTML(list);
    }
  }

  /* ---------- Mahsulot sahifasi ---------- */
  function addViewed(id) {
    state.viewed = [id, ...state.viewed.filter((x) => x !== id)].slice(0, MAX_VIEWED);
    store.set(KEYS.viewed, state.viewed);
  }

  function renderProduct(entry) {
    const el = $('#view-product');
    const p = state.byId.get(entry.p.id);
    if (!p) {
      el.innerHTML = backHead('') + emptyHTML(ICON.bag, t('not_found_title'), t('not_found_text'), toCatalogBtn());
      return;
    }
    const pd = entry.p;
    if (!p.colors[pd.color]) pd.color = 0;
    const c = p.colors[pd.color];
    const days = deliveryDays();
    const similar = state.products
      .filter((x) => x.id !== p.id && (x.categories || []).some((cat) => (p.categories || []).includes(cat)))
      .slice(0, 8);
    const showColor = p.colors.length > 1 || cName(c);

    el.innerHTML = `
      <div class="pd-media">
        <span class="pd-art" id="pd-art">${ShoeArt.stage(p, pd.color)}</span>
        <button class="round-btn pd-back" type="button" data-back aria-label="${esc(t('back'))}">${ICON.back}</button>
        <div class="pd-actions">
          ${CFG.shareUrl ? `<button class="round-btn" type="button" data-action="share" aria-label="${esc(t('share'))}">${ICON.share}</button>` : ''}
          ${favBtn(p.id, 'round-btn')}
        </div>
        ${tagHTML(p)}
      </div>

      <p class="pd-price">${money(p.price)}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}</p>
      <h1 class="pd-name">${esc(pName(p))}</h1>
      ${days ? `<p class="pd-delivery">${ICON.truck}<span>${esc(t('delivery_in', { time: days }))}</span></p>` : ''}

      ${showColor ? `<div class="opt">
        <div class="opt-head"><h2>${esc(t('color'))}: <span id="color-name">${esc(cName(c))}</span></h2></div>
        ${p.colors.length > 1 ? `<div class="variants" role="group" aria-label="${esc(t('color'))}">${p.colors.map((col, i) =>
          `<button class="variant" type="button" data-color="${i}" aria-pressed="${i === pd.color}" aria-label="${esc(cName(col))}">${ShoeArt.stage(p, i)}</button>`).join('')}</div>` : ''}
      </div>` : ''}

      <div class="opt" id="size-opt">
        <div class="opt-head"><h2>${esc(t('size'))}</h2><button class="link" type="button" data-sheet="size">${esc(t('size_guide'))}</button></div>
        <div class="sizes">${p.sizes.map((s) => {
          const sold = p.soldOut.includes(s);
          return `<button class="size" type="button" data-size="${s}" aria-pressed="${pd.size === s}"${sold ? ` disabled aria-label="${esc(t('sold_out_aria', { size: s }))}"` : ''}>${s}</button>`;
        }).join('')}</div>
        ${p.soldOut.length ? `<p class="size-note">${esc(t('sold_out_note'))}</p>` : ''}
        <p class="size-hint" id="size-hint" hidden>${esc(t('pick_size'))}</p>
      </div>

      ${loc(p, 'description') ? `<div class="opt"><div class="opt-head"><h2>${esc(t('description'))}</h2></div><p class="pd-desc">${esc(loc(p, 'description'))}</p></div>` : ''}
      ${similar.length ? `<section class="sec">${secHead(t('may_like'))}${railHTML(similar)}</section>` : ''}`;
  }

  function selectColor(i) {
    const e = cur();
    const p = state.byId.get(e.p.id);
    if (!p || !p.colors[i] || e.p.color === i) return;
    e.p.color = i;
    e.p.added = null;
    $('#pd-art').innerHTML = ShoeArt.stage(p, i);
    const nm = $('#color-name');
    if (nm) nm.textContent = cName(p.colors[i]);
    $$('#view-product .variant').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.color) === i)));
    haptic('select');
    syncChrome();
  }

  function selectSize(size) {
    const e = cur();
    e.p.size = size;
    e.p.added = null;
    $$('#view-product .size').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.size) === size)));
    $('#size-hint').hidden = true;
    haptic('select');
    syncChrome();
  }

  function addToCart() {
    const e = cur();
    const p = e.v === 'product' && state.byId.get(e.p.id);
    if (!p) return;
    const pd = e.p;
    if (pd.size == null) {
      $('#size-hint').hidden = false;
      const opt = $('#size-opt');
      opt.classList.remove('shake'); void opt.offsetWidth; opt.classList.add('shake');
      opt.scrollIntoView({ block: 'center', behavior: 'smooth' });
      haptic('error');
      return;
    }
    const key = `${p.id}|${pd.size}|${pd.color}`;
    const line = state.cart.find((l) => l.key === key);
    if (line) {
      if (line.qty >= MAX_QTY) { toast(t('max_qty', { n: MAX_QTY })); haptic('warning'); return; }
      line.qty += 1;
      line.sel = true;
    } else {
      if (state.cart.length >= MAX_LINES) { toast(t('cart_full')); haptic('warning'); return; }
      state.cart.push({ key, id: p.id, size: pd.size, color: pd.color, qty: 1, sel: true });
    }
    saveCart();
    pd.added = key;
    haptic('success');
    updateBadge(true);
    toast(t('added'));
    syncChrome();
  }

  /* ---------- Sevimlilar ---------- */
  function toggleFav(id, btn) {
    const on = !isFav(id);
    state.favs = on ? [id, ...state.favs] : state.favs.filter((x) => x !== id);
    store.set(KEYS.favs, state.favs);
    $$(`[data-fav="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute('aria-pressed', String(on)));
    if (on && btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    haptic(on ? 'success' : 'select');
    if (cur().v === 'favorites') renderFavorites();
  }

  function renderFavorites() {
    const list = state.favs.map((id) => state.byId.get(id)).filter(Boolean);
    $('#view-favorites').innerHTML = `<h1 class="page-title">${esc(t('tab_favorites'))}</h1>` + (list.length
      ? gridHTML(list) + `<div class="after-grid"><button class="btn" type="button" data-tab="catalog">${esc(t('to_catalog'))}${ICON.chev}</button></div>`
      : emptyHTML(ICON.heart, t('fav_empty_title'), t('fav_empty_text'), toCatalogBtn()));
  }

  /* ---------- Savat sahifasi ---------- */
  function cartItemHTML(l) {
    const p = state.byId.get(l.id);
    return `<li class="cart-item" data-key="${esc(l.key)}">
      <label class="check"><input type="checkbox" data-sel${isSel(l) ? ' checked' : ''} aria-label="${esc(t('select_item'))}: ${esc(pName(p))}"><span class="box"></span></label>
      <button class="ci-thumb" type="button" data-open="${esc(p.id)}" data-open-color="${l.color}" aria-label="${esc(pName(p))}">${ShoeArt.stage(p, l.color)}</button>
      <div>
        <div class="ci-top">
          <p class="ci-price">${money(p.price * l.qty)}</p>
          <button class="ci-trash" type="button" data-del aria-label="${esc(t('remove'))}">${ICON.trash}</button>
        </div>
        <p class="ci-name">${esc(pName(p))}</p>
        <p class="ci-meta">${esc(lineMeta(l, p))}</p>
        <div class="stepper">
          <button type="button" data-dec aria-label="${esc(t('decrease'))}"${l.qty <= 1 ? ' disabled' : ''}>−</button>
          <output aria-live="polite">${l.qty}</output>
          <button type="button" data-inc aria-label="${esc(t('increase'))}"${l.qty >= MAX_QTY ? ' disabled' : ''}>+</button>
        </div>
      </div>
    </li>`;
  }

  function renderCart() {
    const el = $('#view-cart');
    const title = `<h1 class="page-title">${esc(t('tab_cart'))}</h1>`;
    if (!state.cart.length) {
      el.innerHTML = title + emptyHTML(ICON.bag, t('cart_empty_title'), t('cart_empty_text'), toCatalogBtn());
      return;
    }
    const sel = selLines();
    const fee = Number(state.shop.deliveryFee) || 0;
    const free = Number(state.shop.freeDeliveryFrom) || 0;
    const sub = selSubtotal();
    const left = free - sub;
    el.innerHTML = `${title}
      <div class="cart-tools">
        <label class="check"><input type="checkbox" id="sel-all"${sel.length === state.cart.length ? ' checked' : ''}><span class="box"></span>${esc(t('select_all'))}</label>
        <span class="count">${sel.length} / ${state.cart.length}</span>
      </div>
      <ul class="cart-list">${state.cart.map(cartItemHTML).join('')}</ul>
      ${fee && free && sel.length ? `<div class="free-note">${esc(left > 0 ? t('free_left', { sum: money(left) }) : t('free_reached'))}
        <div class="progress"><i style="width:${Math.min(100, Math.round((sub / free) * 100))}%"></i></div></div>` : ''}
      <button class="link-row" type="button" data-action="support">${esc(t('write_operator'))}${ICON.chev}</button>`;
  }

  function cartChanged() {
    saveCart();
    updateBadge();
    renderCart();
    syncChrome();
  }

  function changeQty(key, delta) {
    const l = state.cart.find((x) => x.key === key);
    if (!l) return;
    l.qty = Math.min(MAX_QTY, Math.max(1, l.qty + delta));
    haptic('select');
    cartChanged();
  }

  function removeLine(key) {
    state.cart = state.cart.filter((x) => x.key !== key);
    haptic('select');
    cartChanged();
  }

  /* ---------- Rasmiylashtirish ---------- */
  const form = () => $('#checkout-form');

  function formatPhone(raw) {
    const value = String(raw || '');
    let d = value.replace(/\D/g, '');
    if (value.trim().startsWith('+') && d.length <= 3 && !value.startsWith('+998')) return '';
    if (value.trim().startsWith('+998') || d.length >= 12) d = d.replace(/^998/, '');
    d = d.slice(0, 9);
    const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
    return '+998' + (parts.length ? ' ' + parts.join(' ') : '');
  }
  const phoneDigits = (v) => {
    const d = String(v || '').replace(/\D/g, '');
    return d.length === 9 ? '998' + d : d;
  };

  let choicesFilled = false;
  function fillCheckout() {
    const f = form().elements;
    const saved = store.get(KEYS.customer, {}) || {};
    if (!f.name.value) f.name.value = saved.name || (tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : '');
    if (!f.phone.value && saved.phone) f.phone.value = formatPhone(saved.phone);
    if (!f.address.value && saved.address) f.address.value = saved.address;
    if (saved.noteDraft !== undefined) {
      // Menyu tugmasidan botga o'tishda yozilgan izoh
      if (!f.note.value) f.note.value = saved.noteDraft;
      const { noteDraft, ...rest } = saved;
      store.set(KEYS.customer, rest);
    }
    if (!choicesFilled) {
      choicesFilled = true;
      if (saved.delivery) f.delivery.value = saved.delivery;
      if (saved.payment) f.payment.value = saved.payment;
    }
  }

  function readForm() {
    const f = form().elements;
    return {
      name: f.name.value.trim().replace(/\s+/g, ' '),
      phone: phoneDigits(f.phone.value),
      delivery: f.delivery.value,
      address: f.address.value.trim(),
      payment: f.payment.value,
      note: f.note.value.trim(),
    };
  }

  function renderCheckout() {
    fillCheckout();
    const { delivery } = readForm();
    $('#field-address').hidden = delivery !== 'courier';
    const pickup = $('#pickup-info');
    pickup.hidden = delivery !== 'pickup';
    pickup.textContent = t('pickup_at', { address: state.shop.address || '—' });

    $('#co-items').innerHTML = selLines().map((l) => {
      const p = state.byId.get(l.id);
      return `<li class="co-item">
        <span class="thumb">${ShoeArt.stage(p, l.color)}</span>
        <div><p>${esc(pName(p))}</p><small>${esc(lineMeta(l, p))}${l.qty > 1 ? ` × ${l.qty}` : ''}</small></div>
        <b>${money(lineSum(l))}</b>
      </li>`;
    }).join('');

    const fee = deliveryFee(delivery);
    $('#checkout-totals').innerHTML = `
      <dt>${esc(t('sum_items', { n: selCount() }))}</dt><dd>${money(selSubtotal())}</dd>
      <dt>${esc(t('sum_delivery'))}</dt><dd>${esc(delivery === 'pickup' ? t('not_needed') : fee ? money(fee) : t('free'))}</dd>
      <dt class="grand">${esc(t('total'))}</dt><dd class="grand">${money(selSubtotal() + fee)}</dd>`;
  }

  function setFieldError(name, message) {
    const field = $('#field-' + name);
    const err = $('#e-' + name);
    if (field) field.classList.toggle('invalid', !!message);
    if (err) err.textContent = message || '';
  }

  function validate(data) {
    const errors = {};
    if (data.name.length < 2) errors.name = t('err_name');
    if (!/^998\d{9}$/.test(data.phone)) errors.phone = t('err_phone');
    if (data.delivery === 'courier' && data.address.length < 5) errors.address = t('err_address');
    ['name', 'phone', 'address'].forEach((k) => setFieldError(k, errors[k]));
    const first = ['name', 'phone', 'address'].find((k) => errors[k]);
    if (first) {
      const input = form().elements[first];
      input.focus();
      input.scrollIntoView({ block: 'center', behavior: 'smooth' });
      haptic('error');
      return false;
    }
    return true;
  }

  function showFormError(text) {
    const el = $('#form-error');
    el.textContent = text || '';
    el.hidden = !text;
    if (text) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function setSending(on) {
    state.sending = on;
    syncChrome();
  }

  async function submitOrder() {
    const lines = selLines();
    if (state.sending || !lines.length) return;
    showFormError('');
    const data = readForm();
    if (!validate(data)) return;

    const saved = store.get(KEYS.customer, {}) || {};
    store.set(KEYS.customer, {
      ...saved, name: data.name, phone: data.phone, address: data.address || saved.address || '',
      delivery: data.delivery, payment: data.payment,
    });

    const payload = {
      v: 1,
      lang,
      items: lines.map((l) => [l.id, l.size, l.color, l.qty]),
      customer: {
        name: data.name,
        phone: '+' + data.phone,
        delivery: data.delivery,
        address: data.delivery === 'courier' ? data.address : '',
        payment: data.payment,
        note: data.note,
      },
    };
    const total = selSubtotal() + deliveryFee(data.delivery);
    const phoneText = formatPhone(data.phone).replace(/ /g, NBSP);
    const queryId = IN_TG && tg.initDataUnsafe ? tg.initDataUnsafe.query_id : null;

    // 1) Bot serveri orqali (menyu tugmasi va havoladan ochilganda ham ishlaydi)
    if (CFG.apiUrl && IN_TG && tg.initData) {
      setSending(true);
      try {
        const res = await fetch(CFG.apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: tg.initData, order: payload }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !body.ok) throw new Error(body.error || t('err_server'));
        finishOrder({ id: body.orderId, total, phone: phoneText }, payload.items);
      } catch (e) {
        showFormError(e instanceof TypeError ? t('err_network') : e.message);
        haptic('error');
      } finally {
        setSending(false);
      }
      return;
    }

    // 2) Bot klaviaturasidagi tugma orqali ochilgan: ma'lumot botga yuboriladi va oyna yopiladi
    if (IN_TG && !queryId) {
      haptic('success');
      recordOrder(null, total, payload.items);
      removeOrdered();
      tg.sendData(JSON.stringify(payload));
      return;
    }

    // 3) Menyu tugmasidan ochilgan, server yo'q: mijozni botga o'tkazamiz. Bot buyurtma tugmasini
    //    yuboradi, u do'konni rasmiylashtirish sahifasida ochadi (savat va ma'lumotlar saqlanadi).
    if (IN_TG && queryId && CFG.botUsername) {
      store.set(KEYS.customer, { ...(store.get(KEYS.customer, {}) || {}), noteDraft: data.note || '' });
      haptic('success');
      try { tg.disableClosingConfirmation(); } catch (e) {}
      tg.openTelegramLink('https://t.me/' + encodeURIComponent(CFG.botUsername) + '?start=checkout-' + lang);
      setTimeout(() => tg.close(), 400);
      return;
    }
    if (IN_TG && queryId) {
      showFormError(t('err_use_button'));
      haptic('error');
      return;
    }

    // 4) Oddiy brauzer: sinov rejimi
    finishOrder({ id: null, total, phone: phoneText, demo: true }, payload.items);
  }

  function recordOrder(id, total, items) {
    state.orders = [{ id, at: Date.now(), total, items }, ...state.orders].slice(0, MAX_ORDERS);
    store.set(KEYS.orders, state.orders);
  }

  function removeOrdered() {
    state.cart = state.cart.filter((l) => !isSel(l));
    saveCart();
    updateBadge();
  }

  function finishOrder(order, items) {
    state.lastOrder = order;
    recordOrder(order.id, order.total, items);
    removeOrdered();
    haptic('success');
    state.stack = [{ v: 'success', p: {} }];
    show(cur());
  }

  function renderSuccess() {
    const o = state.lastOrder || {};
    $('#success-title').textContent = o.id ? t('success_title_id', { id: o.id }) : t('success_title');
    $('#success-text').textContent = t('success_text', { sum: money(o.total || 0), phone: o.phone || '' });
    $('#success-demo').hidden = !o.demo;
    const view = $('#view-success');
    view.classList.remove('play'); void view.offsetWidth; view.classList.add('play');
  }

  /* ---------- Buyurtmalarim ---------- */
  function fmtDate(ms) {
    const opts = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
    try { return new Date(ms).toLocaleString(LOCALES[lang], opts); } catch (e) { return new Date(ms).toLocaleString(); }
  }

  function renderOrders() {
    const list = state.orders;
    $('#view-orders').innerHTML = backHead(t('p_orders')) + (list.length
      ? `<p class="orders-note">${esc(t('orders_note'))}</p>` + list.map((o) => `
        <article class="order-card">
          <div class="order-top"><span>${esc(o.id ? t('order_n', { id: o.id }) : t('order_no_id'))}</span><span>${money(o.total)}</span></div>
          <p class="order-date">${esc(fmtDate(o.at))}, ${esc(t('items_count', { n: arr(o.items).reduce((s, i) => s + (i[3] || 0), 0) }))}</p>
          <div class="order-thumbs">${arr(o.items).slice(0, 6).map(([id, , color]) => {
            const p = state.byId.get(id);
            return p ? `<span>${ShoeArt.stage(p, color)}</span>` : '';
          }).join('')}</div>
        </article>`).join('')
      : emptyHTML(ICON.box, t('orders_empty_title'), t('orders_empty_text'), toCatalogBtn()));
  }

  /* ---------- Profil va sozlamalar ---------- */
  function renderProfile() {
    const saved = store.get(KEYS.customer, {}) || {};
    const name = tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : (saved.name || t('guest'));
    const initials = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const photo = tgUser && tgUser.photo_url;
    const row = (o) => `<li><button class="row" type="button" ${o.act}>
        <span class="ico ${o.color}">${o.icon}</span><span class="row-label">${esc(o.label)}</span>
        ${o.value ? `<span class="row-value">${esc(o.value)}</span>` : ''}${ICON.rowChev}
      </button></li>`;

    $('#view-profile').innerHTML = `
      <div class="profile-head">
        <div class="avatar">${photo ? `<img src="${esc(photo)}" alt="">` : esc(initials || '?')}</div>
        <p class="profile-name">${esc(name)}</p>
        ${tgUser && tgUser.username ? `<p class="profile-user">@${esc(tgUser.username)}</p>` : ''}
      </div>

      <ul class="group">
        ${row({ act: 'data-go="orders"', color: 'ico-black', icon: ICON.box, label: t('p_orders'), value: state.orders.length || '' })}
        ${row({ act: 'data-tab="favorites"', color: 'ico-pink', icon: ICON.heart, label: t('p_favorites'), value: state.favs.length || '' })}
        ${row({ act: 'data-list="flag:viewed"', color: 'ico-blue', icon: ICON.eye, label: t('p_viewed'), value: state.viewed.length || '' })}
      </ul>
      <ul class="group">
        ${row({ act: 'data-sheet="address"', color: 'ico-green', icon: ICON.pin, label: t('p_address'), value: saved.address || t('not_added') })}
      </ul>

      <h2 class="group-title">${esc(t('p_settings'))}</h2>
      <ul class="group">
        ${row({ act: 'data-sheet="lang"', color: 'ico-violet', icon: ICON.globe, label: t('p_language'), value: LANGS[lang] })}
        <li><label class="row" for="theme-switch">
          <span class="ico ico-indigo">${ICON.moon}</span><span class="row-label">${esc(t('p_dark'))}</span>
          <input class="switch" type="checkbox" role="switch" id="theme-switch"${isDark() ? ' checked' : ''}>
        </label></li>
      </ul>

      <ul class="group">
        ${row({ act: 'data-action="support"', color: 'ico-lime', icon: ICON.chat, label: t('p_support') })}
        ${row({ act: 'data-sheet="delivery"', color: 'ico-orange', icon: ICON.truck, label: t('p_delivery') })}
        ${row({ act: 'data-sheet="size"', color: 'ico-teal', icon: ICON.ruler, label: t('p_size_guide') })}
        ${row({ act: 'data-sheet="about"', color: 'ico-grey', icon: ICON.info, label: t('p_about') })}
      </ul>
      <p class="app-foot">${esc(state.shop.name || 'Nilufar Shoes')}</p>`;
  }

  function setLang(code) {
    if (!LANGS[code]) return;
    settings.lang = code;
    saveSettings();
    if (code === lang) { closeSheet(); return; }
    lang = code;
    applyI18n();
    updateBadge();
    ['name', 'phone', 'address'].forEach((k) => setFieldError(k, ''));
    state.homeBuilt = false;
    show(cur(), { restore: true });
    haptic('success');
  }

  /* ---------- Pastdan chiquvchi oynalar ---------- */
  const sheetHead = (title) => `<div class="sheet-head"><h2 id="sheet-title">${esc(title)}</h2>
    <button class="sheet-close" type="button" data-close aria-label="${esc(t('close'))}">${ICON.close}</button></div>`;

  const infoItem = (color, icon, title, lines, extra = '') => `<div class="info-item">
    <span class="ico ${color}">${icon}</span>
    <div><b>${esc(title)}</b>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}${extra ? `<p>${extra}</p>` : ''}</div>
  </div>`;

  const SHEETS = {
    lang: () => sheetHead(t('p_language')) + `<ul class="choice-list" role="radiogroup">${Object.entries(LANGS).map(([code, label]) =>
      `<li><button class="choice" type="button" role="radio" data-lang="${code}" aria-checked="${code === lang}" lang="${code}">${esc(label)}${ICON.check}</button></li>`).join('')}</ul>`,

    size: () => {
      const all = [...new Set(state.products.flatMap((p) => p.sizes))].sort((a, b) => a - b);
      const cm = (eu) => (eu / 1.5 - 1.5).toLocaleString(LOCALES[lang], { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const table = (caption, list) => (list.length ? `<table class="size-table">
        <caption>${esc(caption)}</caption>
        <thead><tr><th>${esc(t('size_col_eu'))}</th><th>${esc(t('size_col_cm'))}</th></tr></thead>
        <tbody>${list.map((s) => `<tr><td>${s}</td><td>${cm(s)}</td></tr>`).join('')}</tbody>
      </table>` : '');
      return sheetHead(t('size_guide')) + `<p>${esc(t('size_intro'))}</p>`
        + table(t('size_adult'), all.filter((s) => s >= 34)) + table(t('size_kids'), all.filter((s) => s < 34));
    },

    delivery: () => {
      const s = state.shop;
      const fee = Number(s.deliveryFee) || 0;
      const free = Number(s.freeDeliveryFrom) || 0;
      const courier = [
        fee ? t('d_fee', { fee: money(fee) }) : t('d_always_free'),
        fee && free ? t('d_free_from', { sum: money(free) }) : '',
        s.deliveryDays ? t('d_time', { time: t('days', { n: s.deliveryDays }) }) : '',
      ].filter(Boolean);
      return sheetHead(t('p_delivery')) + `<div class="info">
        ${infoItem('ico-orange', ICON.truck, t('d_courier'), courier)}
        ${infoItem('ico-green', ICON.pin, t('d_pickup'), [t('d_pickup_text', { address: s.address || '—' })])}
        ${infoItem('ico-blue', ICON.card, t('d_payment'), [t('d_payment_text')])}
      </div>`;
    },

    about: () => {
      const s = state.shop;
      return sheetHead(s.name || 'Nilufar Shoes') + `<div class="info">
        ${s.address ? infoItem('ico-green', ICON.pin, t('a_address'), [s.address]) : ''}
        ${s.phone ? infoItem('ico-blue', ICON.phone, t('a_phone'), [], `<a href="tel:${esc(String(s.phone).replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a>`) : ''}
        ${s.hours ? infoItem('ico-orange', ICON.clock, t('a_hours'), [s.hours]) : ''}
      </div>`;
    },

    address: () => {
      const saved = store.get(KEYS.customer, {}) || {};
      return sheetHead(t('p_address')) + `<p>${esc(t('address_hint'))}</p>
        <textarea class="input sheet-input" id="sheet-address" rows="3" maxlength="200" placeholder="${esc(t('address_ph'))}">${esc(saved.address || '')}</textarea>
        <button class="btn" type="button" data-action="save-address">${esc(t('save'))}</button>`;
    },
  };

  let sheetTimer;
  function openSheet(kind) {
    if (!SHEETS[kind] || !state.ready) return;
    state.sheet = kind;
    $('#sheet-body').innerHTML = SHEETS[kind]();
    const sheet = $('#sheet');
    const bd = $('#sheet-backdrop');
    clearTimeout(sheetTimer);
    sheet.hidden = false;
    bd.hidden = false;
    sheet.scrollTop = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sheet.classList.add('open');
      bd.classList.add('open');
    }));
    document.body.classList.add('locked');
    const close = $('#sheet-body [data-close]');
    if (close) close.focus({ preventScroll: true });
    haptic('select');
    onScroll();
    syncChrome();
  }

  function closeSheet(instant) {
    if (!state.sheet) return;
    state.sheet = null;
    const sheet = $('#sheet');
    const bd = $('#sheet-backdrop');
    sheet.classList.remove('open');
    bd.classList.remove('open');
    document.body.classList.remove('locked');
    clearTimeout(sheetTimer);
    if (instant) { sheet.hidden = true; bd.hidden = true; } else {
      sheetTimer = setTimeout(() => { if (!state.sheet) { sheet.hidden = true; bd.hidden = true; } }, 320);
    }
    onScroll();
    syncChrome();
  }

  /* ---------- Amallar ---------- */
  const ACTIONS = {
    support() {
      const user = String(state.shop.telegram || '').replace(/^@/, '').trim();
      if (!user) { openSheet('about'); return; }
      const url = 'https://t.me/' + encodeURIComponent(user);
      if (IN_TG && tgv('6.1')) tg.openTelegramLink(url);
      else window.open(url, '_blank', 'noopener');
    },
    share() {
      const p = state.byId.get(cur().p.id);
      if (!p || !CFG.shareUrl) return;
      const link = CFG.shareUrl + (CFG.shareUrl.includes('?') ? '&' : '?') + 'startapp=' + encodeURIComponent(p.id);
      const text = pName(p);
      if (IN_TG && tgv('6.1')) {
        tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text));
      } else if (navigator.share) {
        navigator.share({ title: text, url: link }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(link).then(() => toast(t('copied')), () => {});
      }
    },
    'save-address'() {
      const value = $('#sheet-address').value.trim();
      const saved = store.get(KEYS.customer, {}) || {};
      store.set(KEYS.customer, { ...saved, address: value });
      form().elements.address.value = value;
      closeSheet();
      toast(t('saved'));
      haptic('success');
      if (cur().v === 'profile') renderProfile();
    },
    retry() { start(); },
  };

  /* ---------- Navigatsiya ---------- */
  function render(entry, opts = {}) {
    switch (entry.v) {
      case 'home': if (state.homeBuilt) refreshViewed(); else buildHome(); break;
      case 'catalog': renderCatalog(); break;
      case 'favorites': renderFavorites(); break;
      case 'cart': renderCart(); break;
      case 'profile': renderProfile(); break;
      case 'list': renderList(entry); break;
      case 'search':
        renderSearchResults();
        if (!opts.restore) setTimeout(() => $('#search-input').focus(), 250);
        break;
      case 'product':
        if (!opts.restore) addViewed(entry.p.id);
        renderProduct(entry);
        break;
      case 'checkout': showFormError(''); renderCheckout(); break;
      case 'orders': renderOrders(); break;
      case 'success': renderSuccess(); break;
      default: break;
    }
  }

  function show(entry, opts = {}) {
    if (state.sheet) closeSheet(true);
    VIEWS.forEach((v) => { $('#view-' + v).hidden = v !== entry.v; });
    if (state.ready || entry.v === 'success') render(entry, opts);
    const noTabbar = NO_TABBAR.has(entry.v);
    document.body.classList.toggle('grouped', GROUPED.has(entry.v));
    document.body.classList.toggle('tabbar-on', !noTabbar);
    $('#tabbar').hidden = noTabbar;
    updateTabbar();
    window.scrollTo(0, opts.restore ? entry.y || 0 : 0);
    onScroll();
    syncChrome();
    paintTelegram();
  }

  function go(v, p = {}) {
    cur().y = window.scrollY;
    state.stack.push({ v, p });
    show(cur());
  }

  function back() {
    if (state.sheet) { closeSheet(); return; }
    if (state.stack.length > 1) {
      state.stack.pop();
      show(cur(), { restore: true });
    }
  }

  function switchTab(tab) {
    if (state.sheet) closeSheet(true);
    const atRoot = state.stack.length === 1;
    if (atRoot && rootTab() === tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (atRoot && TABS.includes(rootTab())) state.tabY[rootTab()] = window.scrollY;
    state.stack = [{ v: tab, p: {}, y: state.tabY[tab] || 0 }];
    show(cur(), { restore: true });
    haptic('select');
  }

  function updateTabbar() {
    const root = rootTab();
    $$('.tab').forEach((b) => {
      if (b.dataset.tab === root) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }

  function updateBadge(bump) {
    const n = cartCount();
    const b = $('#cart-badge');
    b.hidden = n === 0;
    b.textContent = n > 99 ? '99+' : String(n);
    $('#tab-cart').setAttribute('aria-label', n ? t('cart_aria', { n }) : t('tab_cart'));
    if (bump && n) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }

  function onScroll() {
    const visible = WITH_TO_TOP.has(cur().v) && window.scrollY > 700 && !state.sheet;
    $('#to-top').classList.toggle('show', visible);
  }

  /* ---------- Pastdagi asosiy tugma va Telegram tugmalari ---------- */
  let actionFn = null;

  function setAction(cfg) {
    actionFn = cfg && !cfg.disabled ? cfg.action : null;
    $('#actionbar').hidden = !cfg;
    document.body.classList.toggle('action-on', !!cfg);
    if (!cfg) return;
    const btn = $('#action-btn');
    btn.textContent = cfg.text;
    btn.disabled = !!cfg.disabled;
    btn.classList.toggle('btn-dark', !!cfg.dark);
  }

  function syncChrome() {
    const v = cur().v;
    if (IN_TG && tgv('6.1')) {
      (state.sheet || state.stack.length > 1) ? tg.BackButton.show() : tg.BackButton.hide();
    }
    if (IN_TG && tgv('6.2')) {
      v === 'checkout' ? tg.enableClosingConfirmation() : tg.disableClosingConfirmation();
    }

    let cfg = null;
    if (state.ready) {
      if (v === 'product') {
        const p = state.byId.get(cur().p.id);
        if (p) {
          const allSold = p.sizes.every((s) => p.soldOut.includes(s));
          cfg = cur().p.added
            ? { text: t('go_to_cart'), dark: true, action: () => switchTab('cart') }
            : { text: t('add_to_cart'), action: addToCart, disabled: allSold };
        }
      } else if (v === 'cart' && state.cart.length) {
        cfg = selLines().length
          ? { text: t('checkout_for', { sum: money(selSubtotal()) }), action: () => go('checkout') }
          : { text: t('select_items'), disabled: true };
      } else if (v === 'checkout' && selLines().length) {
        cfg = {
          text: state.sending ? t('sending') : t('place_order', { sum: money(selSubtotal() + deliveryFee(readForm().delivery)) }),
          action: submitOrder,
          disabled: state.sending,
        };
      } else if (v === 'success') {
        cfg = { text: t('back_to_shop'), action: () => switchTab('home') };
      }
    }
    setAction(cfg);
  }

  /* ---------- Hodisalar ---------- */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const el = e.target;
      let m;
      if ((m = el.closest('[data-fav]'))) return toggleFav(m.dataset.fav, m);
      if ((m = el.closest('[data-open]'))) return go('product', { id: m.dataset.open, color: Number(m.dataset.openColor) || 0, size: null });
      if ((m = el.closest('[data-tab]'))) return switchTab(m.dataset.tab);
      if ((m = el.closest('[data-list]'))) return go('list', parseFilter(m.dataset.list));
      if ((m = el.closest('[data-go]'))) return go(m.dataset.go);
      if ((m = el.closest('[data-sheet]'))) return openSheet(m.dataset.sheet);
      if (el.closest('[data-back]')) return back();
      if (el.closest('[data-close]')) return closeSheet();
      if ((m = el.closest('[data-lang]'))) return setLang(m.dataset.lang);
      if ((m = el.closest('[data-seg]'))) {
        if (m.dataset.seg !== state.segment) { state.segment = m.dataset.seg; renderCatalog(); haptic('select'); }
        return undefined;
      }
      if ((m = el.closest('[data-sort]'))) {
        if (m.dataset.sort !== state.sort) { state.sort = m.dataset.sort; render(cur(), { restore: true }); haptic('select'); }
        return undefined;
      }
      if ((m = el.closest('[data-color]')) && cur().v === 'product') return selectColor(Number(m.dataset.color));
      if ((m = el.closest('[data-size]')) && !m.disabled) return selectSize(Number(m.dataset.size));
      if ((m = el.closest('[data-action]')) && ACTIONS[m.dataset.action]) return ACTIONS[m.dataset.action]();
      const item = el.closest('.cart-item');
      if (item) {
        if (el.closest('[data-inc]')) changeQty(item.dataset.key, +1);
        else if (el.closest('[data-dec]')) changeQty(item.dataset.key, -1);
        else if (el.closest('[data-del]')) removeLine(item.dataset.key);
      }
      return undefined;
    });

    document.addEventListener('change', (e) => {
      const el = e.target;
      if (el.id === 'theme-switch') {
        settings.theme = el.checked ? 'dark' : 'light';
        saveSettings();
        applyTheme();
        haptic('select');
      } else if (el.id === 'sel-all') {
        state.cart.forEach((l) => { l.sel = el.checked; });
        haptic('select');
        cartChanged();
      } else if (el.matches('[data-sel]')) {
        const l = state.cart.find((x) => x.key === el.closest('.cart-item').dataset.key);
        if (l) { l.sel = el.checked; haptic('select'); cartChanged(); }
      }
    });

    const search = $('#search-input');
    search.addEventListener('input', () => { state.query = search.value; renderSearchResults(); });
    search.addEventListener('keydown', (e) => { if (e.key === 'Enter') search.blur(); });

    const f = form();
    f.addEventListener('submit', (e) => { e.preventDefault(); submitOrder(); });
    f.addEventListener('change', (e) => {
      if (e.target.name === 'delivery' || e.target.name === 'payment') {
        renderCheckout(); syncChrome(); haptic('select');
      }
    });
    f.addEventListener('input', (e) => {
      const el = e.target;
      if (el.name === 'phone') {
        const formatted = formatPhone(el.value);
        if (formatted !== el.value) el.value = formatted;
      }
      if (['name', 'phone', 'address'].includes(el.name)) setFieldError(el.name, '');
    });
    f.elements.phone.addEventListener('focus', (e) => { if (!e.target.value) e.target.value = '+998 '; });
    f.elements.phone.addEventListener('blur', (e) => { if (e.target.value.trim() === '+998') e.target.value = ''; });

    $('#action-btn').addEventListener('click', () => { if (actionFn) actionFn(); });
    $('#sheet-backdrop').addEventListener('click', () => closeSheet());
    $('#to-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });

    if (IN_TG) {
      if (tgv('6.1')) tg.BackButton.onClick(back);
      tg.onEvent('themeChanged', applyTheme);
      try {
        if (tgv('7.0') && tg.SettingsButton) {
          tg.SettingsButton.onClick(() => switchTab('profile'));
          tg.SettingsButton.show();
        }
      } catch (e) {}
    } else {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    }
  }

  /* ---------- Ishga tushirish ---------- */
  let startHandled = false;

  async function start() {
    try {
      await loadCatalog();
    } catch (e) {
      console.error(e);
      $('#view-' + cur().v).innerHTML = emptyHTML(ICON.info, t('load_error_title'), t('load_error_text'),
        `<button class="btn" type="button" data-action="retry">${esc(t('retry'))}</button>`);
      return;
    }
    state.homeBuilt = false;
    // Mahsulot havolasi orqali ochilgan bo'lsa (startapp=<id>)
    if (!startHandled) {
      startHandled = true;
      const sp = IN_TG && tg.initDataUnsafe ? tg.initDataUnsafe.start_param : new URLSearchParams(location.search).get('product');
      if (sp && state.byId.has(sp)) {
        state.stack = [{ v: 'home', p: {} }, { v: 'product', p: { id: sp, color: 0, size: null } }];
      }
      // Bot yuborgan «Buyurtmani yuborish» tugmasi: to'g'ridan-to'g'ri rasmiylashtirishga
      if (new URLSearchParams(location.search).get('go') === 'checkout') {
        state.stack = selLines().length
          ? [{ v: 'cart', p: {} }, { v: 'checkout', p: {} }]
          : [{ v: 'cart', p: {} }];
      }
    }
    updateBadge();
    show(cur());
  }

  if (IN_TG) {
    document.documentElement.classList.add('in-tg');
    tg.ready();
    tg.expand();
    try { if (tgv('7.7')) tg.disableVerticalSwipes(); } catch (e) {}
  }
  applyI18n();
  applyTheme();
  bindEvents();
  updateBadge();
  show(cur());
  start();
})();
