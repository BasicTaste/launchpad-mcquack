/* Launchpad — quick link dashboard on PocketBase.
 * Plain JavaScript, no build step. All user-supplied text is rendered with
 * textContent (never innerHTML) and links are limited to http(s).
 */
(() => {
  'use strict';

  // ================================================================ helpers
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };

  const PROPS = new Set(['value', 'checked', 'disabled', 'selected', 'hidden', 'multiple']);
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (PROPS.has(k)) el[k] = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    return append(el, kids);
  }
  function append(el, kids) {
    for (const k of kids.flat(Infinity)) {
      if (k === null || k === undefined || k === false) continue;
      el.append(k instanceof Node ? k : document.createTextNode(String(k)));
    }
    return el;
  }
  function clear(el) { while (el.firstChild) el.firstChild.remove(); return el; }

  const ICONS = {
    home: '<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    plusCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l2 2"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    widget: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    // weather
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    cloudSun: '<circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1"/><path d="M19 13h-.9A6 6 0 1 0 12 21h7a4 4 0 0 0 0-8z"/>',
    cloudMoon: '<path d="M9.5 2.5a5 5 0 1 0 5 6.5 4 4 0 0 1-5-6.5z"/><path d="M19 13h-.9A6 6 0 1 0 12 21h7a4 4 0 0 0 0-8z"/>',
    cloud: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    fog: '<path d="M18 7h-1A6 6 0 1 0 9 13h9a3 3 0 0 0 0-6z"/><path d="M4 17h16M6 21h12"/>',
    drizzle: '<path d="M18 8h-1A6 6 0 1 0 9 16h9a4 4 0 0 0 0-8z"/><path d="M8 19l-.5 1.5M12 19l-.5 1.5M16 19l-.5 1.5"/>',
    rain: '<path d="M18 8h-1A6 6 0 1 0 9 16h9a4 4 0 0 0 0-8z"/><path d="M8 18l-1.5 4M12 18l-1.5 4M16 18l-1.5 4"/>',
    snow: '<path d="M18 8h-1A6 6 0 1 0 9 16h9a4 4 0 0 0 0-8z"/><path d="M8 19h.01M12 19h.01M16 19h.01M10 22h.01M14 22h.01"/>',
    storm: '<path d="M18 8h-1A6 6 0 1 0 9 16h9a4 4 0 0 0 0-8z"/><path d="M13 15.5 10.5 19h3L11 22.5"/>',
  };
  function icon(name, label) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); }
    else svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ICONS[name] || ''; // static, trusted markup only
    return svg;
  }

  function toast(msg, kind) {
    const t = h('div', { class: 'toast' + (kind === 'error' ? ' error' : '') }, msg);
    document.getElementById('toasts').append(t);
    setTimeout(() => t.remove(), kind === 'error' ? 6000 : 3000);
  }

  const safeUrl = (u) => (/^https?:\/\/\S+$/i.test(u || '') ? u : '');
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const PALETTE = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0d9488', '#0891b2', '#4f46e5'];
  function hashColor(s) {
    let hash = 0;
    for (const ch of String(s)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
    return PALETTE[hash % PALETTE.length];
  }
  function timeAgo(iso) {
    const t = Date.parse(iso || '');
    if (!isFinite(t)) return '';
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    if (m < 1440) return `${Math.round(m / 60)}h ago`;
    return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  // ==================================================================== API
  function pbMessage(data) {
    if (!data) return '';
    if (data.data && typeof data.data === 'object') {
      const [field, info] = Object.entries(data.data)[0] || [];
      if (field && info && info.message) return `${field.replace(/_/g, ' ')}: ${info.message}`;
    }
    return data.message || '';
  }

  const api = {
    token: store.get('lp_token') || '',
    async req(method, path, body) {
      const headers = {};
      if (this.token) headers.Authorization = this.token;
      let payload;
      if (body instanceof FormData) payload = body;
      else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
      }
      const res = await fetch(path, { method, headers, body: payload, credentials: 'same-origin', cache: 'no-store' });
      const text = await res.text();
      let data = null;
      if (text) { try { data = JSON.parse(text); } catch { data = null; } }
      if (!res.ok) {
        let msg = pbMessage(data) || `Request failed (${res.status})`;
        if (res.status === 429) msg = 'Too many requests. Please wait a minute and try again.';
        const err = new Error(msg);
        err.status = res.status;
        if (res.status === 401 && this.token && !path.includes('auth-with-password')) authLost();
        throw err;
      }
      return data;
    },
    login(identity, password) { return this.req('POST', '/api/collections/users/auth-with-password', { identity, password }); },
    refresh() { return this.req('POST', '/api/collections/users/auth-refresh'); },
    fileToken() { return this.req('POST', '/api/files/token'); },
    async all(coll, sort) {
      const out = [];
      for (let page = 1; page < 1000; page++) {
        const q = new URLSearchParams({ page: String(page), perPage: '500', sort: sort || '' });
        const r = await this.req('GET', `/api/collections/${coll}/records?${q}`);
        out.push(...r.items);
        if (page >= (r.totalPages || 1)) break;
      }
      return out;
    },
    create(coll, data) { return this.req('POST', `/api/collections/${coll}/records`, data); },
    update(coll, id, data) { return this.req('PATCH', `/api/collections/${coll}/records/${encodeURIComponent(id)}`, data); },
    del(coll, id) { return this.req('DELETE', `/api/collections/${coll}/records/${encodeURIComponent(id)}`); },
  };

  // ================================================================== state
  const S = {
    me: null, folders: [], links: [], users: [], widgets: [],
    favs: new Map(),   // link id -> favorite record id
    wdata: new Map(),  // widget id -> { at, data, stale, error, loading }
    edit: false, q: '', fileToken: '', fileTokenAt: 0,
  };
  let F = new Map();        // folder id -> folder
  let kids = new Map();     // parent id ('' = top level) -> [folders]
  let linksIn = new Map();  // folder id -> [links]
  let L = new Map();        // link id -> link
  const isAdmin = () => !!(S.me && S.me.is_admin);
  const editing = () => S.edit && isAdmin();
  const bySort = (a, b) => (a.sort || 0) - (b.sort || 0) || String(a.name || a.title).localeCompare(String(b.name || b.title));

  function index() {
    F = new Map(S.folders.map((f) => [f.id, f]));
    L = new Map(S.links.map((l) => [l.id, l]));
    kids = new Map();
    linksIn = new Map();
    for (const f of S.folders) {
      if (f.parent && !F.has(f.parent)) continue;
      const p = f.parent || '';
      if (!kids.has(p)) kids.set(p, []);
      kids.get(p).push(f);
    }
    for (const l of S.links) {
      if (!linksIn.has(l.folder)) linksIn.set(l.folder, []);
      linksIn.get(l.folder).push(l);
    }
    kids.forEach((arr) => arr.sort(bySort));
    linksIn.forEach((arr) => arr.sort(bySort));
    S.widgets.sort(bySort);
  }
  function pathOf(id) {
    const out = [];
    let cur = F.get(id);
    let guard = 0;
    while (cur && guard++ < 100) { out.unshift(cur); cur = F.get(cur.parent); }
    return out;
  }
  function descendants(id) {
    let folders = 0, links = (linksIn.get(id) || []).length;
    for (const k of kids.get(id) || []) {
      const d = descendants(k.id);
      folders += 1 + d.folders;
      links += d.links;
    }
    return { folders, links };
  }
  const nextSort = (arr) => (arr || []).reduce((m, x) => Math.max(m, x.sort || 0), -1) + 1;

  // recent links (per-browser convenience only)
  const recentKey = () => `lp_recent_${S.me ? S.me.id : ''}`;
  function recentIds() { try { return JSON.parse(store.get(recentKey()) || '[]').filter((x) => typeof x === 'string'); } catch { return []; } }
  function pushRecent(id) {
    const ids = [id, ...recentIds().filter((x) => x !== id)].slice(0, 12);
    store.set(recentKey(), JSON.stringify(ids));
  }

  let tokenPromise = null;
  function ensureFileToken(force) {
    if (!force && S.fileToken && Date.now() - S.fileTokenAt < 90_000) return Promise.resolve();
    if (!tokenPromise) {
      tokenPromise = api.fileToken()
        .then((r) => { S.fileToken = r.token; S.fileTokenAt = Date.now(); })
        .catch(() => {})
        .finally(() => { tokenPromise = null; });
    }
    return tokenPromise;
  }
  function fileUrl(coll, rec) {
    if (!rec || !rec.thumbnail) return '';
    return `/api/files/${coll}/${encodeURIComponent(rec.id)}/${encodeURIComponent(rec.thumbnail)}` +
      `?thumb=0x160&token=${encodeURIComponent(S.fileToken)}`;
  }
  function thumbImg(coll, rec) {
    const img = h('img', { alt: '', src: fileUrl(coll, rec), decoding: 'async' });
    img.addEventListener('error', async () => {
      if (img.dataset.retried) return;
      img.dataset.retried = '1';
      await ensureFileToken(true);
      img.src = fileUrl(coll, rec);
    });
    return img;
  }

  async function loadData() {
    const jobs = [
      api.all('folders', 'sort,name'),
      api.all('links', 'sort,title'),
      api.all('favorites', '-created'),
      api.all('widgets', 'sort,created'),
      ensureFileToken(true),
    ];
    if (isAdmin()) jobs.push(api.all('users', 'name,email'));
    const [folders, links, favs, widgets, , users] = await Promise.all(jobs);
    S.folders = folders;
    S.links = links;
    S.favs = new Map(favs.map((f) => [f.link, f.id]));
    S.widgets = widgets;
    S.users = users || [];
    index();
  }
  async function reload() {
    await loadData();
    renderAll();
  }
  function renderAll() {
    renderSidebar();
    renderContent();
    renderWidgets();
  }

  // ================================================================== auth
  function setAuth(r) {
    api.token = r.token;
    store.set('lp_token', r.token);
    S.me = r.record;
  }
  function clearAuth() {
    api.token = '';
    store.del('lp_token');
    stopTimers();
    Object.assign(S, { me: null, folders: [], links: [], users: [], widgets: [], favs: new Map(), wdata: new Map(), edit: false, q: '', fileToken: '' });
  }
  let lostOnce = false;
  function authLost() {
    if (lostOnce) return;
    lostOnce = true;
    clearAuth();
    closeAllModals();
    showLogin('Your session ended. Please sign in again.');
  }

  const app = document.getElementById('app');

  function showLogin(message) {
    stopTimers();
    app.className = '';
    app.removeAttribute('aria-busy');
    const email = h('input', { type: 'email', name: 'email', autocomplete: 'username', required: true });
    const pass = h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true });
    const err = h('p', { class: 'error-text', role: 'alert' }, message || '');
    const btn = h('button', { class: 'btn primary', type: 'submit' }, 'Sign in');
    const form = h('form', { 'aria-labelledby': 'login-title' },
      h('h1', { id: 'login-title' }, h('img', { src: 'favicon.svg', alt: '' }), 'Launchpad'),
      field('Email', email), field('Password', pass), err, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      btn.disabled = true;
      err.textContent = '';
      try {
        setAuth(await api.login(email.value.trim(), pass.value));
        lostOnce = false;
        await startApp();
      } catch (ex) {
        err.textContent = ex.status === 400 ? 'Incorrect email or password.' : ex.message;
        btn.disabled = false;
        pass.select();
      }
    });
    clear(app).append(h('main', { class: 'login' }, form));
    email.focus();
  }

  // ================================================================= shell
  let els = {};
  const timers = [];
  function stopTimers() { while (timers.length) clearInterval(timers.pop()); }

  async function startApp() {
    app.setAttribute('aria-busy', 'true');
    await loadData();
    buildShell();
    app.removeAttribute('aria-busy');
    app.className = '';
    renderAll();
    // keep widgets fresh (server caches for 15 minutes)
    timers.push(setInterval(() => S.widgets.forEach((w) => loadWidget(w, false, true)), 5 * 60 * 1000));
  }

  function buildShell() {
    const sidebar = h('nav', { class: 'sidebar', 'aria-label': 'Main' });
    const widgets = h('aside', { class: 'widgets', 'aria-label': 'Widgets' });
    const search = h('input', { type: 'search', placeholder: 'Search links…   /', 'aria-label': 'Search links' });
    search.addEventListener('input', () => { S.q = search.value.trim(); renderContent(); });
    search.addEventListener('keydown', (e) => { if (e.key === 'Escape') { search.value = ''; S.q = ''; renderContent(); } });

    const clock = h('span', { class: 'clock', 'aria-hidden': 'true' });
    const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
    tick();
    timers.push(setInterval(tick, 15000));

    const editBtn = isAdmin()
      ? h('button', { class: 'btn small edit-toggle', 'aria-pressed': String(S.edit), onclick: () => {
          S.edit = !S.edit;
          editBtn.setAttribute('aria-pressed', String(S.edit));
          renderAll();
        } }, icon('edit'), 'Edit')
      : null;

    const menuToggle = h('button', { class: 'icon-btn plain menu-toggle', 'aria-label': 'Open menu', onclick: () => shell.classList.toggle('nav-open') }, icon('menu'));
    const gear = h('button', { class: 'icon-btn plain', 'aria-label': 'Account and settings', 'aria-haspopup': 'menu' }, icon('gear'));
    gear.addEventListener('click', (e) => { e.stopPropagation(); accountMenu(gear, false); });

    const content = h('main', { class: 'content', id: 'content', tabindex: '-1' });
    const shell = h('div', { class: 'shell' },
      sidebar,
      h('div', { class: 'main' },
        h('header', { class: 'topbar' },
          menuToggle,
          h('button', { class: 'icon-btn hist', 'aria-label': 'Back', onclick: () => history.back() }, icon('left')),
          h('button', { class: 'icon-btn hist', 'aria-label': 'Forward', onclick: () => history.forward() }, icon('right')),
          h('div', { class: 'search', role: 'search' }, icon('search'), search),
          h('div', { class: 'spacer' }),
          editBtn,
          clock,
          gear),
        content),
      widgets);
    shell.addEventListener('click', (e) => {
      if (shell.classList.contains('nav-open') && !sidebar.contains(e.target) && !menuToggle.contains(e.target)) shell.classList.remove('nav-open');
    });
    clear(app).append(shell);
    els = { shell, sidebar, content, search, widgets };
  }

  // Small popup menu anchored to a button.
  let openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  document.addEventListener('click', (e) => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); });
  function popMenu(anchor, items, up) {
    closeMenu();
    const menu = h('div', { class: 'popmenu', role: 'menu' });
    for (const it of items) {
      if (!it) continue;
      if (it === '-') { menu.append(h('hr')); continue; }
      if (it.info) { menu.append(h('div', { class: 'who' }, it.info)); continue; }
      menu.append(h('button', { role: 'menuitem', onclick: () => { closeMenu(); anchor.focus(); it.run(); } }, icon(it.icon), it.label));
    }
    menu.addEventListener('keydown', (e) => {
      const btns = [...menu.querySelectorAll('button')];
      const i = btns.indexOf(document.activeElement);
      if (e.key === 'Escape') { closeMenu(); anchor.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    });
    document.body.append(menu);
    const r = anchor.getBoundingClientRect();
    const w = menu.offsetWidth, hgt = menu.offsetHeight;
    const left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8));
    menu.style.left = `${up ? Math.max(8, r.left) : left}px`;
    menu.style.top = `${up ? Math.max(8, r.top - hgt - 6) : r.bottom + 6}px`;
    openMenu = menu;
    const first = menu.querySelector('button');
    if (first) first.focus();
  }
  function accountMenu(anchor, up) {
    popMenu(anchor, [
      { info: S.me.name ? `${S.me.name} · ${S.me.email}` : S.me.email },
      '-',
      isAdmin() && { icon: 'users', label: 'Manage users', run: usersManager },
      isAdmin() && { icon: 'plusCircle', label: 'Create category', run: () => folderEditor(null, '') },
      isAdmin() && { icon: 'widget', label: 'Add widget', run: () => widgetEditor(null) },
      { icon: 'key', label: 'Change password', run: changePassword },
      '-',
      { icon: 'logout', label: 'Sign out', run: () => { clearAuth(); showLogin(); } },
    ], up);
  }

  // ================================================================ routing
  function route() {
    const h_ = location.hash;
    if (h_ === '#/favorites') return { type: 'favorites' };
    const m = h_.match(/^#\/f\/([A-Za-z0-9_-]+)$/);
    return m ? { type: 'folder', id: m[1] } : { type: 'home' };
  }
  window.addEventListener('hashchange', async () => {
    if (!S.me || !els.content) return;
    S.q = '';
    els.search.value = '';
    els.shell.classList.remove('nav-open');
    await ensureFileToken();
    renderSidebar();
    renderContent();
    window.scrollTo(0, 0);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && els.search && !e.target.closest('input, textarea, select, [contenteditable]') && !document.querySelector('.backdrop')) {
      e.preventDefault();
      els.search.focus();
    }
  });

  // ================================================================ sidebar
  function renderSidebar() {
    const sb = clear(els.sidebar);
    const r = route();
    const activeRoot = r.type === 'folder' && F.has(r.id) ? (pathOf(r.id)[0] || {}).id : null;

    sb.append(h('div', { class: 'brand' }, h('img', { src: 'favicon.svg', alt: '' }), 'Launchpad'));
    sb.append(h('div', { class: 'pills' },
      h('a', { class: 'pill', href: '#/', 'aria-current': r.type === 'home' ? 'page' : null }, icon('home'), 'Home'),
      h('button', { class: 'pill', onclick: () => { els.shell.classList.remove('nav-open'); els.search.focus(); } }, icon('search'), 'Search'),
      isAdmin() ? h('button', { class: 'pill', onclick: () => folderEditor(null, '') }, icon('plusCircle'), 'Create category') : null,
      h('a', { class: 'pill fav', href: '#/favorites', 'aria-current': r.type === 'favorites' ? 'page' : null },
        icon('heart'), 'Favorites', S.favs.size ? h('span', { class: 'count' }, String(S.favs.size)) : null)));

    sb.append(h('hr', { class: 'side-sep' }));
    const cats = kids.get('') || [];
    const ul = h('ul', { class: 'nav', 'aria-label': 'Categories' });
    for (const c of cats) {
      const li = h('li', { dataset: { sortId: c.id } },
        h('a', { href: `#/f/${c.id}`, 'aria-current': c.id === activeRoot ? 'page' : null, draggable: 'false' },
          h('span', { class: 'dot' }), h('span', { class: 'name' }, c.name),
          editing() ? h('span', { class: 'grip', title: 'Drag to reorder' }, icon('grip')) : null));
      if (editing()) li.draggable = true;
      ul.append(li);
    }
    if (!cats.length) ul.append(h('li', { class: 'muted', text: 'No categories yet' }));
    if (editing()) enableSort(ul, 'folders', { vertical: true });
    sb.append(ul);

    const acct = h('button', { class: 'pill', 'aria-haspopup': 'menu' },
      icon('user'),
      h('span', { class: 'who' }, h('strong', null, 'My Account'), h('span', null, S.me.name || S.me.email)));
    acct.addEventListener('click', (e) => { e.stopPropagation(); accountMenu(acct, true); });
    sb.append(h('div', { class: 'side-foot' }, acct));
  }

  // ================================================================ content
  function renderContent() {
    const c = clear(els.content);
    c.classList.toggle('editing', editing());
    if (S.q) return renderSearch(c);
    const r = route();
    if (r.type === 'folder') return renderFolder(c, r.id);
    if (r.type === 'favorites') return renderFavorites(c);
    return renderHome(c);
  }

  function section(title, body, extra) {
    return h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, title), extra || null),
      body);
  }
  function addTile(label, fn) {
    return h('button', { class: 'add-tile', onclick: fn }, icon('plus'), label);
  }

  function renderHome(c) {
    const cats = kids.get('') || [];
    const recent = recentIds().map((id) => L.get(id)).filter(Boolean);
    const favs = [...S.favs.keys()].map((id) => L.get(id)).filter(Boolean);

    if (recent.length) c.append(section('Recent', h('div', { class: 'row' }, recent.map((l) => linkTile(l)))));
    if (favs.length) {
      c.append(section('Favorites', h('div', { class: 'row' }, favs.map((l) => linkTile(l))),
        h('a', { class: 'open', href: '#/favorites' }, 'See all', icon('chevron'))));
    }
    if (!cats.length) {
      c.append(h('div', { class: 'empty' },
        isAdmin()
          ? [h('p', null, 'Start by creating your first category. It will appear in the left menu.'),
             h('button', { class: 'btn primary', onclick: () => folderEditor(null, '') }, icon('plus'), 'Create category')]
          : h('p', null, 'No categories have been shared with you yet. Ask an administrator for access.')));
      return;
    }
    for (const cat of cats) {
      const items = [
        ...(linksIn.get(cat.id) || []).map((l) => linkTile(l)),
        ...(kids.get(cat.id) || []).map((f) => folderTile(f)),
      ];
      c.append(section(cat.name,
        items.length ? h('div', { class: 'row' }, items) : h('p', { class: 'muted', text: 'Nothing here yet.' }),
        h('a', { class: 'open', href: `#/f/${cat.id}` }, 'Open', icon('chevron'))));
    }
  }

  function renderFavorites(c) {
    c.append(h('div', { class: 'page-head' }, h('h1', null, 'Favorites')));
    const favs = [...S.favs.keys()].map((id) => L.get(id)).filter(Boolean);
    if (!favs.length) {
      c.append(h('div', { class: 'empty' }, h('p', null, 'Hover over any link and click the star to keep it here.')));
      return;
    }
    const where = (l) => pathOf(l.folder).map((p) => p.name).join(' / ');
    c.append(h('div', { class: 'grid' }, favs.map((l) => linkTile(l, { sub: where(l) }))));
  }

  // A category or folder page: its own links on top, then one section per sub-folder.
  function renderFolder(c, id) {
    const f = F.get(id);
    if (!f) {
      c.append(h('div', { class: 'empty' }, h('p', null, "This page doesn't exist or you don't have access to it."),
        h('a', { class: 'btn', href: '#/' }, 'Go home')));
      return;
    }
    const path = pathOf(id);
    if (path.length > 1) {
      const crumbs = h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' });
      path.forEach((p, i) => {
        if (i) crumbs.append(icon('chevron'));
        crumbs.append(i === path.length - 1 ? h('span', { 'aria-current': 'page' }, p.name) : h('a', { href: `#/f/${p.id}` }, p.name));
      });
      c.append(crumbs);
    }

    const ed = editing();
    c.append(h('div', { class: 'page-head' }, h('h1', null, f.name),
      ed ? [
        h('button', { class: 'btn small', onclick: () => folderEditor(null, f.id) }, icon('folder'), 'New section'),
        h('button', { class: 'btn small', onclick: () => linkEditor(null, f.id) }, icon('plus'), 'New link'),
        h('button', { class: 'btn small', onclick: () => folderEditor(f) }, icon('edit'), f.parent ? 'Edit section' : 'Edit category'),
      ] : null));

    const subs = kids.get(id) || [];
    const ls = linksIn.get(id) || [];

    if (ls.length || (ed && !subs.length)) {
      const grid = h('div', { class: 'grid' }, ls.map((l) => linkTile(l, { sortable: true })));
      if (ed) { grid.append(addTile('New link', () => linkEditor(null, f.id))); enableSort(grid, 'links'); }
      c.append(subs.length ? section('Links', grid) : h('div', { class: 'section' }, grid));
    }

    if (subs.length) {
      const wrap = h('div', { class: 'sections' }, subs.map((s) => sectionBlock(s)));
      if (ed) enableSort(wrap, 'folders', { vertical: true, handle: '.grip' });
      c.append(wrap);
    }

    if (ed && subs.length) {
      c.append(h('button', { class: 'btn', onclick: () => folderEditor(null, f.id) }, icon('plus'), 'Add a section'));
    }
    if (!subs.length && !ls.length && !ed) {
      c.append(h('div', { class: 'empty' }, h('p', null, 'Nothing here yet.')));
    }
  }

  function sectionBlock(sf) {
    const ed = editing();
    const subFolders = kids.get(sf.id) || [];
    const ls = linksIn.get(sf.id) || [];
    const nF = subFolders.length, nL = ls.length;
    const count = [nL ? plural(nL, 'link') : '', nF ? plural(nF, 'folder') : ''].filter(Boolean).join(' · ');

    let body;
    if (nF || nL || ed) {
      body = h('div', { class: 'grid' },
        ls.map((l) => linkTile(l, { sortable: true })),
        subFolders.map((f) => folderTile(f)));
      if (ed) { body.append(addTile('New link', () => linkEditor(null, sf.id))); enableSort(body, 'links'); }
    } else {
      body = h('p', { class: 'muted', text: 'Nothing here yet.' });
    }
    return h('section', { class: 'section', dataset: { sortId: sf.id } },
      h('div', { class: 'section-head' },
        ed ? h('button', { class: 'grip', type: 'button', 'aria-label': `Drag to reorder ${sf.name}`, title: 'Drag to reorder' }, icon('grip')) : null,
        h('h2', null, h('a', { href: `#/f/${sf.id}` }, sf.name)),
        count ? h('span', { class: 'count' }, count) : null,
        ed ? h('button', { class: 'icon-btn', 'aria-label': `Edit section ${sf.name}`, title: 'Edit section', onclick: () => folderEditor(sf) }, icon('edit')) : null),
      body);
  }

  function renderSearch(c) {
    const q = S.q.toLowerCase();
    const where = (folderId) => pathOf(folderId).map((p) => p.name).join(' / ');
    const fs = S.folders.filter((f) => f.name.toLowerCase().includes(q));
    const ls = S.links.filter((l) => l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q));
    c.append(h('div', { class: 'page-head' }, h('h1', null, `Results for “${S.q}”`)));
    if (!fs.length && !ls.length) {
      c.append(h('div', { class: 'empty' }, h('p', null, 'No matching links or folders.')));
      return;
    }
    if (ls.length) c.append(section('Links', h('div', { class: 'grid' }, ls.map((l) => linkTile(l, { sub: where(l.folder) })))));
    if (fs.length) c.append(section('Folders', h('div', { class: 'grid' }, fs.map((f) => folderTile(f, { sub: where(f.parent) || 'Category' })))));
  }

  // ================================================================= tiles
  function linkArt(l) {
    if (l.thumbnail) {
      const art = h('div', { class: `art image-bg-${l.image_background === 'black' ? 'black' : 'white'}` }, thumbImg('links', l));
      return art;
    }
    const art = h('div', { class: 'art mono' }, h('span', { class: 'letter', 'aria-hidden': 'true' },
      (String(l.title).match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()));
    art.style.setProperty('--mono', hashColor(l.title));
    return art;
  }

  function linkTile(l, opts = {}) {
    const href = safeUrl(l.url);
    const art = linkArt(l);
    art.append(h('span', { class: 'go', 'aria-hidden': 'true' }, icon('arrow')));
    const a = h('a', { class: 'tile', href: href || '#', title: `${l.title}\n${l.url}`, draggable: 'false' },
      art,
      h('div', { class: 't-title' }, l.title),
      h('div', { class: 't-sub' }, opts.sub || hostOf(l.url)));
    if (!l.same_tab) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    if (!href) a.addEventListener('click', (e) => e.preventDefault());
    else {
      const remember = () => pushRecent(l.id);
      a.addEventListener('click', remember);
      a.addEventListener('auxclick', remember);
    }

    const faved = S.favs.has(l.id);
    const star = h('button', {
      class: 'tile-btn star', type: 'button', 'aria-pressed': String(faved),
      'aria-label': `${faved ? 'Remove' : 'Add'} ${l.title} ${faved ? 'from' : 'to'} favorites`,
      title: faved ? 'Remove from favorites' : 'Add to favorites',
      onclick: (e) => { e.preventDefault(); toggleFavorite(l); },
    }, icon('star'));

    const wrap = h('div', { class: 'tile-wrap' }, a, star);
    if (editing()) {
      wrap.append(h('button', { class: 'tile-btn edit', type: 'button', 'aria-label': `Edit link ${l.title}`, title: 'Edit link', onclick: (e) => { e.preventDefault(); linkEditor(l); } }, icon('edit')));
      if (opts.sortable) { wrap.draggable = true; wrap.dataset.sortId = l.id; }
    }
    return wrap;
  }

  function folderTile(f, opts = {}) {
    const nF = (kids.get(f.id) || []).length;
    const nL = (linksIn.get(f.id) || []).length;
    const meta = [nL ? plural(nL, 'link') : '', nF ? plural(nF, 'folder') : ''].filter(Boolean).join(' · ') || 'Empty';
    const art = f.thumbnail ? h('div', { class: 'art' }, thumbImg('folders', f)) : h('div', { class: 'art folder' }, icon('folder'));
    art.append(h('span', { class: 'go', 'aria-hidden': 'true' }, icon('arrow')));
    const a = h('a', { class: 'tile', href: `#/f/${f.id}`, title: f.name, draggable: 'false' },
      art, h('div', { class: 't-title' }, f.name), h('div', { class: 't-sub' }, opts.sub || meta));
    const wrap = h('div', { class: 'tile-wrap' }, a);
    if (editing()) {
      wrap.append(h('button', { class: 'tile-btn edit', type: 'button', 'aria-label': `Edit ${f.name}`, title: 'Edit', onclick: (e) => { e.preventDefault(); folderEditor(f); } }, icon('edit')));
    }
    return wrap;
  }

  async function toggleFavorite(l) {
    const favId = S.favs.get(l.id);
    try {
      if (favId) {
        await api.del('favorites', favId);
        S.favs.delete(l.id);
      } else {
        const rec = await api.create('favorites', { user: S.me.id, link: l.id });
        S.favs.set(l.id, rec.id);
      }
      renderSidebar();
      renderContent();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  // ======================================================== drag to reorder
  // opts.vertical: compare Y instead of X; opts.handle: only start dragging from this selector
  function enableSort(container, coll, opts = {}) {
    let dragEl = null;
    const items = () => [...container.children].filter((x) => x.dataset && x.dataset.sortId);
    if (opts.handle) {
      container.addEventListener('mousedown', (e) => {
        const hdl = e.target.closest(opts.handle);
        const item = hdl && hdl.closest('[data-sort-id]');
        if (item && item.parentElement === container) item.draggable = true;
      });
    }
    container.addEventListener('dragstart', (e) => {
      const t = e.target.closest && e.target.closest('[data-sort-id]');
      // A link tile is draggable as a wrapper, but dragstart can originate from
      // the tile's anchor or image. Accept any descendant of the direct item.
      if (!t || t.parentElement !== container) return;
      dragEl = t;
      t.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', t.dataset.sortId);
    });
    container.addEventListener('dragover', (e) => {
      if (!dragEl) return;
      e.preventDefault();
      let over = e.target.closest && e.target.closest('[data-sort-id]');
      while (over && over.parentElement !== container) over = over.parentElement.closest('[data-sort-id]');
      if (!over || over === dragEl) return;
      const r = over.getBoundingClientRect();
      const after = opts.vertical ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
      container.insertBefore(dragEl, after ? over.nextSibling : over);
    });
    container.addEventListener('drop', (e) => { if (dragEl) e.preventDefault(); });
    container.addEventListener('dragend', () => {
      if (!dragEl) return;
      dragEl.classList.remove('dragging');
      if (opts.handle) dragEl.draggable = false;
      dragEl = null;
      saveOrder(coll, items().map((x) => x.dataset.sortId));
    });
  }

  async function saveOrder(coll, ids) {
    const list = coll === 'folders' ? S.folders : coll === 'links' ? S.links : S.widgets;
    const map = new Map(list.map((x) => [x.id, x]));
    const jobs = [];
    ids.forEach((id, i) => {
      const it = map.get(id);
      if (it && it.sort !== i) { it.sort = i; jobs.push(api.update(coll, id, { sort: i })); }
    });
    if (!jobs.length) return;
    try {
      await Promise.all(jobs);
      index();
      renderAll();
    } catch (e) {
      toast(e.message, 'error');
      await reload();
    }
  }

  // ================================================================ widgets
  const WMO = [
    [[0], 'Clear', 'sun', 'moon'],
    [[1], 'Mostly clear', 'cloudSun', 'cloudMoon'],
    [[2], 'Partly cloudy', 'cloudSun', 'cloudMoon'],
    [[3], 'Overcast', 'cloud'],
    [[45, 48], 'Fog', 'fog'],
    [[51, 53, 55], 'Drizzle', 'drizzle'],
    [[56, 57], 'Freezing drizzle', 'drizzle'],
    [[61, 63], 'Rain', 'rain'],
    [[65], 'Heavy rain', 'rain'],
    [[66, 67], 'Freezing rain', 'rain'],
    [[71, 73, 77], 'Snow', 'snow'],
    [[75], 'Heavy snow', 'snow'],
    [[80, 81], 'Showers', 'rain'],
    [[82], 'Heavy showers', 'rain'],
    [[85, 86], 'Snow showers', 'snow'],
    [[95], 'Thunderstorms', 'storm'],
    [[96, 99], 'Storms with hail', 'storm'],
  ];
  function wmo(code, isDay = true) {
    const row = WMO.find((r) => r[0].includes(code)) || [[], 'Unknown', 'cloud'];
    return { text: row[1], icon: !isDay && row[3] ? row[3] : row[2] };
  }

  function renderWidgets() {
    const aside = clear(els.widgets);
    const list = S.widgets.filter((w) => w.enabled || isAdmin());
    const show = list.length > 0 || editing();
    els.shell.classList.toggle('no-widgets', !show);
    if (!show) return;
    for (const w of list) aside.append(widgetCard(w));
    if (editing()) {
      aside.append(h('button', { class: 'add-widget', onclick: () => widgetEditor(null) }, icon('plus'), 'Add widget'));
      if (!aside.dataset.sortable) { aside.dataset.sortable = '1'; enableSort(aside, 'widgets', { vertical: true }); }
    }
  }

  function widgetCard(w) {
    const card = h('article', { class: 'widget', dataset: { widgetId: w.id, sortId: w.id }, 'aria-label': w.title || (w.type === 'weather' ? 'Weather' : 'News') });
    if (editing()) {
      card.draggable = true;
      card.append(h('button', { class: 'tile-btn edit', type: 'button', 'aria-label': `Edit widget ${w.title || w.type}`, title: 'Edit widget', onclick: () => widgetEditor(w) }, icon('edit')));
      if (!w.enabled) card.append(h('span', { class: 'hidden-badge' }, 'Hidden'));
    }
    const body = h('div', { class: 'widget-body' });
    card.append(body);
    fillWidget(body, w);
    loadWidget(w, false, false);
    return card;
  }

  async function loadWidget(w, force, quiet) {
    const cur = S.wdata.get(w.id);
    if (cur && cur.loading) return;
    if (!force && cur && cur.at && Date.now() - cur.at < 10 * 60 * 1000) return;
    if (!force && cur && cur.error && quiet) return;
    S.wdata.set(w.id, Object.assign({}, cur, { loading: true }));
    try {
      const r = await api.req('GET', `/api/launchpad/widgets/${encodeURIComponent(w.id)}${force && isAdmin() ? '?refresh=1' : ''}`);
      S.wdata.set(w.id, { at: Date.now(), data: r.data, fetchedAt: r.at, stale: !!r.stale });
    } catch (e) {
      S.wdata.set(w.id, { error: e.message, at: 0 });
    }
    const body = els.widgets && els.widgets.querySelector(`[data-widget-id="${CSS.escape(w.id)}"] .widget-body`);
    if (body) fillWidget(body, w);
  }

  function fillWidget(body, w) {
    clear(body);
    const st = S.wdata.get(w.id);
    if (!st || (!st.data && !st.error)) {
      body.append(h('div', { class: 'widget-msg' }, `Loading ${w.title || (w.type === 'weather' ? 'weather' : 'news')}…`));
      return;
    }
    if (st.error && !st.data) {
      body.append(h('div', { class: 'widget-msg error' }, h('strong', null, w.title || 'Widget'), h('br'), st.error));
      return;
    }
    if (w.type === 'weather') body.append(weatherView(w, st.data));
    else body.append(newsView(w, st));
  }

  function weatherView(w, d) {
    const unit = d.units === 'c' ? '°C' : '°F';
    const now = wmo(d.current.code, d.current.isDay);
    const box = h('div', { class: 'wx' + (d.current.isDay ? '' : ' night') },
      h('div', { class: 'wx-top' },
        h('div', null,
          h('div', { class: 'wx-loc' }, w.title || d.location || 'Weather'),
          h('div', { class: 'wx-temp' }, `${d.current.temp}${unit}`)),
        h('div', { class: 'wx-now' }, icon(now.icon), now.text)),
      h('div', { class: 'wx-meta' },
        `Feels like ${d.current.feels}° · Humidity ${d.current.humidity}% · Wind ${d.current.wind} ${d.units === 'c' ? 'km/h' : 'mph'}`));
    const ul = h('ul', { class: 'wx-days', 'aria-label': 'Forecast' });
    d.days.forEach((day, i) => {
      const [y, m, dd] = String(day.date).split('-').map(Number);
      const label = i === 0 ? 'Today' : new Date(y, (m || 1) - 1, dd || 1).toLocaleDateString([], { weekday: 'long' });
      const c = wmo(day.code, true);
      ul.append(h('li', null,
        h('span', null, label),
        icon(c.icon, c.text),
        h('span', { class: 'hi' }, `${day.max}°`),
        h('span', { class: 'lo' }, `${day.min}°`)));
    });
    box.append(ul);
    return box;
  }

  function newsView(w, st) {
    const d = st.data;
    const box = h('div', { class: 'news' }, h('h3', null, w.title || d.feedTitle || 'News'));
    if (!d.items.length) {
      box.append(h('p', { class: 'stale' }, 'No stories right now.'));
      return box;
    }
    const ul = h('ul');
    for (const it of d.items) {
      const href = safeUrl(it.link);
      if (!href) continue;
      const meta = [it.source || d.feedTitle, timeAgo(it.date)].filter(Boolean).join(' · ');
      const a = h('a', { href, target: '_blank', rel: 'noopener noreferrer' },
        h('span', { class: 'txt' }, meta ? h('span', { class: 'meta' }, meta) : null, h('span', { class: 'headline' }, it.title)));
      if (it.image && /^https:\/\//i.test(it.image)) {
        const img = h('img', { src: it.image, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' });
        img.addEventListener('error', () => img.remove());
        a.append(img);
      }
      ul.append(h('li', null, a));
    }
    box.append(ul);
    if (st.stale) box.append(h('p', { class: 'stale' }, 'Showing saved stories. The feed could not be reached.'));
    return box;
  }

  // ================================================================= modals
  const modalRoot = document.getElementById('modal-root');
  let modalSeq = 0;
  function closeAllModals() { clear(modalRoot); }

  function field(label, input, hint) {
    return h('label', { class: 'field' }, h('span', null, label), input, hint ? h('small', null, hint) : null);
  }
  function check(label, input) {
    return h('label', { class: 'check' }, input, h('span', null, label));
  }

  /**
   * actions: [{ label, kind: 'primary'|'danger'|'', left: bool, run: async () => boolean|void }]
   * A `run` that returns false keeps the dialog open.
   */
  function openModal({ title, body, actions, wide }) {
    closeMenu();
    const id = `m${++modalSeq}`;
    const prev = document.activeElement;
    const err = h('p', { class: 'error-text', role: 'alert' });
    const footer = h('footer');
    const box = h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      h('header', null, h('h2', { id }, title),
        h('button', { class: 'icon-btn plain', 'aria-label': 'Close', onclick: () => close() }, icon('close'))),
      h('div', { class: 'body' }, body, err),
      footer);
    const backdrop = h('div', { class: 'backdrop' }, box);
    function close() {
      backdrop.remove();
      // don't steal focus from a dialog that was opened in the meantime
      if (!modalRoot.children.length && prev && prev.focus && document.contains(prev)) prev.focus();
    }
    const buttons = [];
    for (const a of actions || []) {
      const b = h('button', { class: `btn ${a.kind || ''} ${a.left ? 'left' : ''}`, type: 'button' }, a.label);
      b.addEventListener('click', async () => {
        err.textContent = '';
        buttons.forEach((x) => { x.disabled = true; });
        try {
          const keep = a.run ? await a.run() : undefined;
          if (keep !== false) close();
        } catch (ex) {
          err.textContent = ex.message || String(ex);
        } finally {
          buttons.forEach((x) => { x.disabled = false; });
        }
      });
      buttons.push(b);
      footer.append(b);
    }
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !['checkbox', 'radio', 'file'].includes(e.target.type) && !e.target.dataset.enter) {
        const primary = buttons.find((b) => b.classList.contains('primary'));
        if (primary) { e.preventDefault(); primary.click(); }
      }
      if (e.key === 'Tab') {
        const f = [...box.querySelectorAll('button, a[href], input, select, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    modalRoot.append(backdrop);
    const first = box.querySelector('.body input:not([type="file"]):not(.sr-only), .body select') || buttons[buttons.length - 1];
    if (first) first.focus();
    return { close, box };
  }

  function confirmDialog(title, message, okLabel) {
    return new Promise((resolve) => {
      let answered = false;
      const m = openModal({
        title,
        body: h('p', null, message),
        actions: [
          { label: 'Cancel', run: () => { answered = true; resolve(false); } },
          { label: okLabel || 'Delete', kind: 'danger', run: () => { answered = true; resolve(true); } },
        ],
      });
      const obs = new MutationObserver(() => {
        if (!document.contains(m.box)) { obs.disconnect(); if (!answered) resolve(false); }
      });
      obs.observe(modalRoot, { childList: true });
    });
  }

  function thumbPicker(coll, rec, background) {
    const state = { file: null, remove: false, objUrl: '' };
    const preview = h('div', { class: 'thumb-preview' });
    const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true' });
    const choose = h('button', { class: 'btn small', type: 'button', onclick: () => input.click() }, icon('image'), 'Choose image…');
    const remove = h('button', { class: 'btn small ghost', type: 'button' }, icon('trash'), 'Remove image');
    function show() {
      clear(preview);
      preview.classList.toggle('black', background && background() === 'black');
      if (state.objUrl) URL.revokeObjectURL(state.objUrl);
      state.objUrl = '';
      if (state.file) {
        state.objUrl = URL.createObjectURL(state.file);
        preview.append(h('img', { src: state.objUrl, alt: 'Selected image preview' }));
      } else if (rec && rec.thumbnail && !state.remove) {
        preview.append(thumbImg(coll, rec));
      } else {
        preview.append(h('span', null, 'No image'));
      }
      remove.hidden = !(state.file || (rec && rec.thumbnail && !state.remove));
    }
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      if (!f) return;
      if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { toast('Please choose a PNG, JPG, WebP or GIF image.', 'error'); input.value = ''; return; }
      if (f.size > 2 * 1024 * 1024) { toast('Images must be 2 MB or smaller.', 'error'); input.value = ''; return; }
      state.file = f;
      state.remove = false;
      show();
    });
    remove.addEventListener('click', () => { state.file = null; state.remove = true; input.value = ''; show(); });
    show();
    return {
      el: h('div', { class: 'field' }, h('span', null, 'Thumbnail'),
        h('div', { class: 'thumb-picker' }, preview, h('div', { class: 'thumb-actions' }, choose, remove, input)),
        h('small', null, 'Square images look best. PNG, JPG, WebP or GIF, up to 2 MB.')),
      apply(fd) {
        if (state.file) fd.append('thumbnail', state.file);
        else if (state.remove) fd.append('thumbnail', '');
      },
      refresh: show,
    };
  }

  function folderSelect(selectedId, excludeId, includeTop) {
    const sel = h('select');
    if (includeTop) sel.append(h('option', { value: '', selected: !selectedId }, '— Left menu (category) —'));
    const walk = (pid, depth) => {
      for (const f of kids.get(pid) || []) {
        if (f.id === excludeId) continue; // also hides its sub-folders
        sel.append(h('option', { value: f.id, selected: f.id === selectedId },
          '   '.repeat(depth) + (depth ? '└ ' : '') + f.name));
        walk(f.id, depth + 1);
      }
    };
    walk('', 0);
    return sel;
  }

  // ================================================================ editors
  function linkEditor(link, folderId) {
    const isNew = !link;
    const title = h('input', { type: 'text', maxlength: '100', value: link ? link.title : '' });
    const url = h('input', { type: 'text', inputmode: 'url', maxlength: '2048', placeholder: 'https://', value: link ? link.url : '' });
    const folder = folderSelect(link ? link.folder : folderId, null, false);
    const same = h('input', { type: 'checkbox', checked: !!(link && link.same_tab) });
    const imageBackground = h('select', null,
      h('option', { value: 'white', selected: !link || link.image_background !== 'black' }, 'White'),
      h('option', { value: 'black', selected: !!(link && link.image_background === 'black') }, 'Black'));
    const picker = thumbPicker('links', link, () => imageBackground.value);
    imageBackground.addEventListener('change', () => picker.refresh());

    const actions = [];
    if (!isNew) {
      actions.push({ label: 'Delete', kind: 'danger', left: true, run: async () => {
        if (!(await confirmDialog('Delete link', `Delete “${link.title}”?`))) return false;
        await api.del('links', link.id);
        toast('Link deleted');
        await reload();
      } });
    }
    actions.push({ label: 'Cancel' });
    actions.push({ label: 'Save', kind: 'primary', run: async () => {
      let u = url.value.trim();
      if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
      if (!/^https?:\/\/\S+$/i.test(u)) throw new Error('Enter a web address that starts with http:// or https://');
      let t = title.value.trim();
      if (!t) t = hostOf(u) || u;
      if (!folder.value) throw new Error('Choose where this link goes.');
      const fd = new FormData();
      fd.append('title', t.slice(0, 100));
      fd.append('url', u);
      fd.append('folder', folder.value);
      fd.append('same_tab', same.checked ? 'true' : 'false');
      fd.append('image_background', imageBackground.value);
      if (isNew || folder.value !== link.folder) fd.append('sort', String(nextSort(linksIn.get(folder.value))));
      picker.apply(fd);
      if (isNew) await api.create('links', fd); else await api.update('links', link.id, fd);
      toast(isNew ? 'Link added' : 'Link saved');
      await reload();
    } });

    openModal({
      title: isNew ? 'New link' : 'Edit link',
      body: [
        field('Web address', url, 'Example: https://helpdesk.example.org'),
        field('Name', title, 'Leave blank to use the site address.'),
        field('Show in', folder),
        check('Open in the same tab', same),
        field('Image background', imageBackground, 'Used behind the link image on its tile.'),
        picker.el,
      ],
      actions,
    });
  }

  function folderEditor(folder, parentId) {
    const isNew = !folder;
    const startParent = folder ? (folder.parent || '') : (parentId || '');
    const name = h('input', { type: 'text', maxlength: '100', value: folder ? folder.name : '' });
    const parent = folderSelect(startParent, folder ? folder.id : null, true);
    const picker = thumbPicker('folders', folder);

    // Who can see this category (top level only). Admins always see everything.
    const viewers = new Set(folder ? folder.viewers || [] : []);
    const people = S.users.filter((u) => !u.is_admin);
    const boxes = people.map((u) => check(u.name ? `${u.name} (${u.email})` : u.email,
      h('input', { type: 'checkbox', value: u.id, checked: viewers.has(u.id) })));
    const access = h('div', { class: 'field' },
      h('span', null, 'Who can see this category'),
      h('div', { class: 'checklist' },
        boxes.length ? boxes : h('p', { class: 'muted', text: 'No non-admin users yet. Add them under My Account → Manage users.' })),
      h('small', null, 'Administrators can always see every category. Access includes all sections and links inside it.'));
    const syncAccess = () => { access.hidden = parent.value !== ''; };
    parent.addEventListener('change', syncAccess);
    syncAccess();

    const noun = (p) => (p ? 'section' : 'category');
    const actions = [];
    if (!isNew) {
      actions.push({ label: 'Delete', kind: 'danger', left: true, run: async () => {
        const d = descendants(folder.id);
        const inside = d.folders || d.links ? ` This also deletes ${plural(d.folders, 'section')} and ${plural(d.links, 'link')} inside it.` : '';
        if (!(await confirmDialog(`Delete ${noun(folder.parent)}`, `Delete “${folder.name}”?${inside}`))) return false;
        const r = route();
        const wasInside = r.type === 'folder' && pathOf(r.id).some((p) => p.id === folder.id);
        await api.del('folders', folder.id);
        toast('Deleted');
        if (wasInside) location.hash = folder.parent ? `#/f/${folder.parent}` : '#/';
        await reload();
      } });
    }
    actions.push({ label: 'Cancel' });
    actions.push({ label: 'Save', kind: 'primary', run: async () => {
      const n = name.value.trim();
      if (!n) throw new Error('Enter a name.');
      const fd = new FormData();
      fd.append('name', n);
      fd.append('parent', parent.value);
      if (isNew || parent.value !== startParent) fd.append('sort', String(nextSort(kids.get(parent.value))));
      if (parent.value === '') {
        const ids = boxes.map((b) => b.querySelector('input')).filter((cb) => cb.checked).map((cb) => cb.value);
        if (ids.length) ids.forEach((id) => fd.append('viewers', id)); else fd.append('viewers', '');
      } else {
        fd.append('viewers', '');
      }
      picker.apply(fd);
      const rec = isNew ? await api.create('folders', fd) : await api.update('folders', folder.id, fd);
      toast(isNew ? `${parent.value ? 'Section' : 'Category'} created` : 'Saved');
      await reload();
      if (isNew && rec && rec.id && !parent.value) location.hash = `#/f/${rec.id}`;
    } });

    openModal({
      title: isNew ? `New ${noun(startParent)}` : `Edit ${noun(folder.parent)}`,
      body: [
        field('Name', name, startParent || (folder && folder.parent) ? 'Example: Network, Printers, Student Systems' : 'Example: Gaming, Security, Help Desk'),
        field('Inside', parent, 'Choose “Left menu” to make this a category.'),
        access,
        picker.el,
      ],
      actions,
    });
  }

  function widgetEditor(widget) {
    const isNew = !widget;
    const cfg = Object.assign({}, widget && widget.config && typeof widget.config === 'object' ? widget.config : {});
    const type = h('select', { disabled: !isNew },
      h('option', { value: 'weather', selected: !widget || widget.type === 'weather' }, 'Weather'),
      h('option', { value: 'rss', selected: !!widget && widget.type === 'rss' }, 'News (RSS feed)'));
    const title = h('input', { type: 'text', maxlength: '100', value: widget ? widget.title || '' : '' });
    const enabled = h('input', { type: 'checkbox', checked: widget ? !!widget.enabled : true });

    // weather fields
    let picked = cfg.lat !== undefined ? { name: cfg.name, lat: cfg.lat, lon: cfg.lon, region: '' } : null;
    const place = h('input', { type: 'search', placeholder: 'City or ZIP code', 'data-enter': '1' });
    const pickedText = h('small', null, picked ? `Selected: ${picked.name}` : 'No location selected yet.');
    const results = h('div', { class: 'geo-results', role: 'radiogroup', 'aria-label': 'Matching locations' });
    const units = h('select', null,
      h('option', { value: 'f', selected: cfg.units !== 'c' }, '°F'),
      h('option', { value: 'c', selected: cfg.units === 'c' }, '°C'));
    async function findPlace() {
      clear(results);
      const q = place.value.trim();
      if (q.length < 2) return;
      results.append(h('span', { class: 'muted' }, 'Searching…'));
      try {
        const r = await api.req('GET', `/api/launchpad/geocode?q=${encodeURIComponent(q)}`);
        clear(results);
        if (!r.results.length) { results.append(h('span', { class: 'muted' }, 'No matches. Try just the city name.')); return; }
        for (const g of r.results) {
          const rb = h('input', { type: 'radio', name: 'geo' });
          rb.addEventListener('change', () => {
            picked = g;
            pickedText.textContent = `Selected: ${g.name}${g.region ? ', ' + g.region : ''}`;
          });
          results.append(h('label', null, rb, `${g.name}${g.region ? ', ' + g.region : ''}`));
        }
      } catch (e) {
        clear(results);
        results.append(h('span', { class: 'error-text' }, e.message));
      }
    }
    place.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); findPlace(); } });
    const weatherFields = h('div', null,
      h('div', { class: 'field' }, h('span', null, 'Location'),
        h('div', { class: 'inline' }, place, h('button', { class: 'btn', type: 'button', onclick: findPlace }, icon('search'), 'Find')),
        results, pickedText),
      field('Units', units));

    // rss fields
    const feed = h('input', { type: 'url', placeholder: 'https://example.org/feed.xml', value: cfg.url || '' });
    const limit = h('select', null, [3, 4, 5, 6, 8, 10, 12, 15].map((n) => h('option', { value: String(n), selected: Number(cfg.limit || 6) === n }, String(n))));
    const images = h('input', { type: 'checkbox', checked: cfg.images !== false });
    const rssFields = h('div', null,
      field('Feed address (RSS or Atom)', feed, 'Most news sites, vendors and status pages publish one. Look for "RSS" or a feed icon.'),
      field('Stories to show', limit),
      check('Show story images', images));

    const sync = () => { weatherFields.hidden = type.value !== 'weather'; rssFields.hidden = type.value !== 'rss'; };
    type.addEventListener('change', sync);
    sync();

    const actions = [];
    if (!isNew) {
      actions.push({ label: 'Delete', kind: 'danger', left: true, run: async () => {
        if (!(await confirmDialog('Delete widget', `Delete the “${widget.title || widget.type}” widget?`))) return false;
        await api.del('widgets', widget.id);
        S.wdata.delete(widget.id);
        toast('Widget deleted');
        await reload();
      } });
    }
    actions.push({ label: 'Cancel' });
    actions.push({ label: 'Save', kind: 'primary', run: async () => {
      let config;
      if (type.value === 'weather') {
        if (!picked) throw new Error('Search for a location and pick one from the list.');
        config = { name: picked.name, lat: Number(picked.lat), lon: Number(picked.lon), units: units.value };
      } else {
        const u = feed.value.trim();
        if (!/^https?:\/\/\S+$/i.test(u)) throw new Error('Enter a feed address that starts with http:// or https://');
        config = { url: u, limit: Number(limit.value), images: images.checked };
      }
      const body = { type: type.value, title: title.value.trim(), config, enabled: enabled.checked };
      if (isNew) body.sort = nextSort(S.widgets);
      const rec = isNew ? await api.create('widgets', body) : await api.update('widgets', widget.id, body);
      S.wdata.delete(rec.id);
      toast(isNew ? 'Widget added' : 'Widget saved');
      await reload();
    } });

    openModal({
      title: isNew ? 'Add widget' : 'Edit widget',
      body: [
        field('Type', type),
        field('Title', title, 'Optional. Example: “Springfield, TN” or “Top Stories”.'),
        weatherFields,
        rssFields,
        check('Show to everyone', enabled),
      ],
      actions,
    });
  }

  // ================================================================== users
  function usersManager() {
    const cats = kids.get('') || [];
    const list = h('ul', { class: 'user-list' });
    for (const u of S.users) {
      const n = cats.filter((c) => (c.viewers || []).includes(u.id)).length;
      list.append(h('li', null,
        h('div', { class: 'who' }, h('strong', null, u.name || u.email), h('span', null, u.email)),
        u.is_admin ? h('span', { class: 'badge admin' }, 'Admin') : h('span', { class: 'badge' }, plural(n, 'category')),
        h('button', { class: 'btn small', 'aria-label': `Edit ${u.name || u.email}`, onclick: () => { m.close(); userEditor(u); } }, icon('edit'), 'Edit')));
    }
    const m = openModal({
      title: 'Users',
      wide: true,
      body: [
        h('p', { class: 'muted', text: 'Admins can see and edit everything. Other users can only view the categories you give them.' }),
        list,
      ],
      actions: [
        { label: 'Close' },
        { label: 'Add user', kind: 'primary', run: () => { userEditor(null); } },
      ],
    });
  }

  function userEditor(user) {
    const isNew = !user;
    const isSelf = !!(user && user.id === S.me.id);
    const name = h('input', { type: 'text', maxlength: '100', value: user ? user.name || '' : '' });
    const email = h('input', { type: 'email', autocomplete: 'off', value: user ? user.email : '' });
    const pw = h('input', { type: 'password', autocomplete: 'new-password' });
    const pw2 = h('input', { type: 'password', autocomplete: 'new-password' });
    const admin = h('input', { type: 'checkbox', checked: !!(user && user.is_admin), disabled: isSelf });
    const cats = kids.get('') || [];
    const boxes = cats.map((c) => check(c.name, h('input', { type: 'checkbox', value: c.id, checked: !!(user && (c.viewers || []).includes(user.id)) })));
    const catField = h('div', { class: 'field' }, h('span', null, 'Categories this user can view'),
      h('div', { class: 'checklist' }, boxes.length ? boxes : h('p', { class: 'muted', text: 'No categories yet.' })));
    const syncAdmin = () => { catField.hidden = admin.checked; };
    admin.addEventListener('change', syncAdmin);
    syncAdmin();

    const actions = [];
    if (!isNew && !isSelf) {
      actions.push({ label: 'Delete', kind: 'danger', left: true, run: async () => {
        if (!(await confirmDialog('Delete user', `Delete ${user.name || user.email}? They will no longer be able to sign in.`))) return false;
        await api.del('users', user.id);
        toast('User deleted');
        await reload();
        usersManager();
      } });
    }
    actions.push({ label: 'Cancel', run: () => { usersManager(); } });
    actions.push({ label: 'Save', kind: 'primary', run: async () => {
      const body = { name: name.value.trim(), email: email.value.trim() };
      if (!body.email) throw new Error('Enter an email address.');
      if (!isSelf) body.is_admin = admin.checked;
      if (!isSelf && (isNew || pw.value)) {
        if (pw.value.length < 10) throw new Error('Passwords must be at least 10 characters.');
        if (pw.value !== pw2.value) throw new Error("The passwords don't match.");
        body.password = pw.value;
        body.passwordConfirm = pw2.value;
      }
      if (isNew) { body.verified = true; body.emailVisibility = false; }
      const rec = isNew ? await api.create('users', body) : await api.update('users', user.id, body);

      const want = new Set(boxes.map((b) => b.querySelector('input')).filter((cb) => cb.checked && !admin.checked).map((cb) => cb.value));
      const jobs = [];
      for (const c of cats) {
        const has = (c.viewers || []).includes(rec.id);
        if (want.has(c.id) && !has) jobs.push(api.update('folders', c.id, { 'viewers+': rec.id }));
        if (!want.has(c.id) && has) jobs.push(api.update('folders', c.id, { 'viewers-': rec.id }));
      }
      await Promise.all(jobs);
      toast(isNew ? 'User created' : 'User saved');
      if (isSelf) S.me = Object.assign({}, S.me, rec);
      await reload();
      usersManager();
    } });

    openModal({
      title: isNew ? 'Add user' : `Edit ${user.name || user.email}`,
      body: [
        field('Name', name),
        field('Email (used to sign in)', email),
        isSelf
          ? h('p', { class: 'muted', text: 'To change your own password, use My Account → Change password.' })
          : [field(isNew ? 'Password' : 'New password', pw, isNew ? 'At least 10 characters.' : 'Leave blank to keep the current password.'),
             field('Confirm password', pw2)],
        check(isSelf ? 'Administrator (you can’t remove your own admin access)' : 'Administrator — can see and edit everything', admin),
        catField,
      ],
      actions,
    });
  }

  function changePassword() {
    const cur = h('input', { type: 'password', autocomplete: 'current-password' });
    const pw = h('input', { type: 'password', autocomplete: 'new-password' });
    const pw2 = h('input', { type: 'password', autocomplete: 'new-password' });
    openModal({
      title: 'Change password',
      body: [field('Current password', cur), field('New password', pw, 'At least 10 characters.'), field('Confirm new password', pw2)],
      actions: [
        { label: 'Cancel' },
        { label: 'Change password', kind: 'primary', run: async () => {
          if (pw.value.length < 10) throw new Error('Passwords must be at least 10 characters.');
          if (pw.value !== pw2.value) throw new Error("The new passwords don't match.");
          const email = S.me.email;
          try {
            await api.update('users', S.me.id, { oldPassword: cur.value, password: pw.value, passwordConfirm: pw2.value });
          } catch (e) {
            if (e.status === 400) throw new Error('Your current password is incorrect, or the new one was rejected.');
            throw e;
          }
          // Changing the password signs out other sessions; get a fresh token for this one.
          setAuth(await api.login(email, pw.value));
          toast('Password changed');
        } },
      ],
    });
  }

  // =================================================================== boot
  (async function boot() {
    if (api.token) {
      try { setAuth(await api.refresh()); } catch { clearAuth(); }
    }
    if (!S.me) return showLogin();
    try {
      await startApp();
    } catch (e) {
      clearAuth();
      showLogin(e.message);
    }
  })();
})();
