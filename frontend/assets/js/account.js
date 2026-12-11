// Authenticated data comes from the server, never from demo/local profiles.
(() => {
  const { t, PRODUCTS, state, money, date, esc, href, $, $$, toast, renderProductCards, onChange, onRoute, applyLang } = SZ;
  const root = $('main[data-page="account"]'); if (!root) return;
  const auth = SZAuth, ACTIVE = ['pay', 'new', 'prep', 'ready', 'way', 'review'];
  let tab = 'account', orderTab = 'active', open = null, orders = [], loadError = false, loadedUser = null, loadingUser = null, requestVersion = 0;
  function orderHTML(order) {
    const expanded = open === order.id;
    return `<li class="order ${expanded ? 'is-open' : ''}"><button class="order-row" data-open="${esc(order.id)}" aria-expanded="${expanded}">
      <span class="o-when"><b>${date(order.date)}</b></span><span class="o-main"><b>${esc(order.number)}</b><small>${t(order.receive === 'pickup' ? 'pickup' : 'courier')}</small></span>
      <span class="o-thumbs">${order.items.slice(0, 3).map(i => `<span><span class="media-slot"><img src="${esc(i.image)}" alt=""></span></span>`).join('')}</span>
      <span class="o-total">${money(order.total)}</span><span class="pill pill-${esc(order.status)}">${t('st_' + order.status)}</span><svg class="ico o-chev" aria-hidden="true"><use href="#i-chev"/></svg></button>
      ${expanded ? `<div class="order-detail"><div class="od-items">${order.items.map(i => `<div class="od-item"><a href="${href('product-' + i.id)}"><span class="media-slot"><img src="${esc(i.image)}" alt=""></span></a><span><b>${esc(i.name)}</b><small>${i.size ? `${t('size')} ${esc(i.size)}, ` : ''}${i.qty} ${t('items')}</small></span><span class="od-price">${money(i.price * i.qty)}</span></div>`).join('')}</div></div>` : ''}</li>`;
  }
  function renderOrders() {
    const active = orders.filter(o => ACTIVE.includes(o.status)), history = orders.filter(o => !ACTIVE.includes(o.status));
    $('#oActiveN', root).textContent = active.length; $('#oHistN', root).textContent = history.length;
    const empty = loadError ? `<li class="muted-empty">${t('accountLoadError')} <button class="btn-text" data-reload-orders>${t('retry')}</button></li>` : `<li class="muted-empty">${t('noOrders')}</li>`;
    $('#orderList', root).innerHTML = (orderTab === 'active' ? active : history).map(orderHTML).join('') || empty;
    $('#recentOrders', root).innerHTML = orders.slice(0, 3).map(orderHTML).join('') || empty;
    $('#nOrders', root).textContent = active.length || ''; $('#stActive', root).textContent = active.length;
  }
  async function loadOrders(force = false) {
    const id = auth.user?.id;
    if (!id || !force && (loadingUser === id || loadedUser === id)) return;
    const version = ++requestVersion; loadingUser = id;
    try {
      const result = await auth.api('/orders');
      if (version !== requestVersion || auth.user?.id !== id) return;
      orders = result.orders; loadedUser = id; loadError = false;
    } catch { if (version === requestVersion) loadError = true; }
    finally { if (version === requestVersion) { loadingUser = null; renderOrders(); } }
  }
  function renderFavs() {
    const favs = PRODUCTS.filter(p => state.favs.has(p.id));
    renderProductCards($('#favList', root), favs, { noTag: true });
    if (!favs.length) $('#favList', root).innerHTML = `<p class="muted-empty">${t('favEmpty')}</p>`;
    $('#nFavs', root).textContent = favs.length || ''; $('#stFavs', root).textContent = favs.length;
  }
  function renderAddr() {
    $('#addrList', root).innerHTML = (auth.user?.addresses || []).map((a, i) => `<div class="addr ${a.main ? 'is-main' : ''}"><span class="addr-ico"><svg class="ico" aria-hidden="true"><use href="#i-map"/></svg></span><span class="addr-text"><b>${esc(a.title || t('address'))}</b><small>${esc(a.text)}</small></span><button class="icon-btn" data-del-addr="${i}" aria-label="${esc(t('remove'))}"><svg class="ico" aria-hidden="true"><use href="#i-trash"/></svg></button></div>`).join('');
  }
  function fillProfile() {
    const p = auth.user; if (!p) return;
    for (const [id, value] of Object.entries({ pFirst: p.first, pLast: p.last, pPhone: p.phone, pEmail: p.email, pBday: p.bday, pLang: p.lang })) $('#' + id, root).value = value || '';
    $('#pLang', root).dispatchEvent(new Event('change', { bubbles: true }));
  }
  function render() {
    const p = auth.user;
    $('#accountLoading', root).hidden = true; $('#accountLogin', root).hidden = !!p; $('#accountLayout', root).hidden = !p;
    $('#hello', root).textContent = p?.first ? t('hello', p.first) : t('guestAccount');
    if (!p) return;
    $('#accName', root).textContent = `${p.first} ${p.last}`.trim() || t('customer'); $('#accPhone', root).textContent = p.phone + (p.vip ? ' · ' + t('vipBadge') : '');
    $('#avatar', root).textContent = ((p.first[0] || '') + (p.last[0] || '')).toUpperCase() || '•';
    $('#stBonus', root).textContent = '0'; $('#bonusBig', root).textContent = '0'; $('#bonusBar', root).style.width = '0%';
    $('#bonusNext', root).textContent = ''; $('#ledger', root).innerHTML = `<li class="muted-empty">${t('bonusUnavailable')}</li>`;
    renderOrders(); renderFavs(); renderAddr(); showTab(tab); loadOrders();
  }
  function showTab(value) {
    tab = ['account', 'orders', 'favorites', 'bonus', 'addresses', 'profile'].includes(value) ? value : 'account';
    $$('.acc-pane', root).forEach(p => { p.hidden = p.dataset.pane !== tab; });
    $$('#accMenu a', root).forEach(a => a.classList.toggle('is-current', a.dataset.tab === tab));
    $$('.actions .action').forEach(a => a.classList.toggle('is-current', a.dataset.nav === (tab === 'favorites' ? 'favorites' : 'account')));
  }
  $('#accountSignIn', root).addEventListener('click', () => auth.require());
  $('#logout', root).addEventListener('click', async e => {
    const button = e.target.closest('button'); button.disabled = true;
    try { await auth.logout(); } catch (error) { toast(auth.errorMessage(error)); } finally { button.disabled = false; }
  });
  root.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'), ot = e.target.closest('[data-otab]');
    if (o) { open = open === o.dataset.open ? null : o.dataset.open; renderOrders(); }
    if (ot) { orderTab = ot.dataset.otab; $$('[data-otab]', root).forEach(b => b.setAttribute('aria-selected', b === ot)); renderOrders(); }
    if (e.target.closest('[data-reload-orders]')) loadOrders(true);
  });
  $('#profileForm', root).addEventListener('submit', async e => {
    e.preventDefault(); const button = $('[type="submit"]', e.target); button.disabled = true; $('#profileError', root).textContent = '';
    try {
      await auth.saveProfile({ first: $('#pFirst', root).value, last: $('#pLast', root).value, email: $('#pEmail', root).value, bday: $('#pBday', root).value, lang: $('#pLang', root).value });
      if (auth.user.lang !== state.lang) { state.lang = auth.user.lang; SZ.store.set('sz-lang', state.lang); applyLang(); }
      toast(t('saved'));
    } catch (error) { $('#profileError', root).textContent = auth.errorMessage(error); } finally { button.disabled = false; }
  });
  $('#addAddrBtn', root).addEventListener('click', () => { const form = $('#addrForm', root); form.hidden = !form.hidden; if (!form.hidden) $('#aTitle', root).focus(); });
  $('#addrForm', root).addEventListener('submit', async e => {
    e.preventDefault(); const button = $('[type="submit"]', e.target); button.disabled = true;
    try {
      await auth.saveProfile({ addresses: [...auth.user.addresses, { title: $('#aTitle', root).value, text: $('#aText', root).value }] });
      e.target.reset(); e.target.hidden = true; toast(t('saved'));
    } catch (error) { toast(auth.errorMessage(error)); } finally { button.disabled = false; }
  });
  $('#addrList', root).addEventListener('click', async e => {
    const button = e.target.closest('[data-del-addr]'); if (!button) return;
    button.disabled = true;
    try { await auth.saveProfile({ addresses: auth.user.addresses.filter((_, i) => i !== +button.dataset.delAddr) }); }
    catch (error) { toast(auth.errorMessage(error)); button.disabled = false; }
  });
  $$('#accMenu a', root).forEach(a => { a.href = href(a.dataset.tab); });
  onRoute(route => { if (SZ.pageOf(route) === 'account') showTab(route); });
  auth.onChange(p => {
    if (!p || loadedUser && loadedUser !== p.id) { orders = []; loadedUser = null; loadingUser = null; ++requestVersion; }
    fillProfile(); render();
  });
  auth.ready.then(() => { fillProfile(); render(); });
  onChange(render);
})();
