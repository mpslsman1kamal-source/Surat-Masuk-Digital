/* app.js — state, sinkronisasi (SWR), router, shell, login */
const NAV = [
  { k: 'dashboard', t: 'Dashboard', i: 'dashboard', r: 'APR' },
  { k: 'surat', t: 'Surat Masuk', i: 'inbox', r: 'APR' },
  { k: 'distribusi', t: 'Distribusi Disposisi', i: 'send', r: 'A', cnt: () => (App.S.disposisi || []).filter(d => d.status === 'Menunggu Distribusi').length },
  { k: 'disposisi-masuk', t: 'Disposisi Masuk', i: 'clip', r: 'R', cnt: () => (App.S.disposisi || []).filter(d => (d.penerima[0] || {}).status === 'Belum Dibaca').length },
  { k: 'riwayat', t: 'Riwayat Disposisi', i: 'history', r: 'AP' },
  { k: 'laporan', t: 'Laporan', i: 'chart', r: 'AP' },
  { k: 'pengguna', t: 'Pengguna', i: 'users', r: 'A' }
];
const RK = { Admin: 'A', Pimpinan: 'P', Penerima: 'R' };
const A = {}; // registri aksi: data-act="nama"

const App = {
  S: null, act: Date.now(), lastSync: 0, ui: {
    surat: { tab: 'baru', q: '', from: '', to: '', sd: '', page: 1 }, dist: { tab: 'menunggu', page: 1 }, dm: { st: '', page: 1 },
    riw: { q: '', st: '', pri: '', page: 1 }, lap: { from: '', to: '', st: '', pri: '', jab: '', q: '' }, usr: { tab: 'pengguna' }
  },
  me() { return this.S && this.S.me; },
  role() { return this.S ? RK[this.S.me.role] : ''; },
  cacheKey() { return 'smd_data_v1'; },

  ingest(d) {
    if (!d) return;
    if (d.changed === false) { this.S.dv = d.dv; this.dot('ok'); return; }
    if (d.surat) { this.S = Object.assign(this.S || {}, d); }
    try { localStorage.setItem(this.cacheKey(), JSON.stringify(this.S)); } catch (e) {}
    this.dot('ok');
    if (this.shellOn) { this.navCounts(); this.rerender(); }
  },
  dot(s) { const e = $('#sdot'); if (e) e.className = 'sync' + (s === 'ok' ? '' : ' ' + s); },
  async sync(force) {
    if (!this.S || this._busy) return; this._busy = true; this.dot('busy');
    try { const r = await Api.call('sync', { v: force ? '' : this.S.dv, fresh: force === 'fresh' }); this.lastSync = Date.now(); this.ingest(r); }
    catch (e) { this.dot('off'); if (!e.net && !/Sesi/.test(e.message)) console.warn(e.message); }
    finally { this._busy = false; }
  },
  refreshSoon() { setTimeout(() => this.sync(true), 800); },

  async start() {
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { this.act = Date.now(); }, { passive: true }));
    addEventListener('visibilitychange', () => { if (!document.hidden) this.sync(); });
    addEventListener('online', () => this.sync(true));
    addEventListener('hashchange', () => this.route());
    document.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a && A[a.dataset.act]) { e.preventDefault(); A[a.dataset.act](a, e); } });
    document.addEventListener('change', e => { const a = e.target.closest('[data-chg]'); if (a && A[a.dataset.chg]) A[a.dataset.chg](a, e); });
    document.addEventListener('input', e => { const a = e.target.closest('[data-inp]'); if (a && A[a.dataset.inp]) A[a.dataset.inp](a, e); });
    setInterval(() => { if (document.hidden || !this.S || !this.shellOn) return; const idle = Date.now() - this.act > 120000; if (Date.now() - this.lastSync > (idle ? 120000 : 30000)) this.sync(); }, 5000);
    new MutationObserver(() => { if (this.dirty && !$('.modal') && !$('.drawer')) { this.dirty = false; this.navCounts(); this.rerender(); } }).observe(document.body, { childList: true });
    Api.onAuth = () => { if (this.shellOn) this.logout(true, 'Sesi berakhir. Silakan masuk kembali.'); };
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.pwa = e; const b = $('#pwabtn'); if (b) b.classList.remove('hide'); });

    // Mulai instan dari cache lokal (SWR), lalu sinkron di latar
    if (Api.token) {
      let c = null; try { c = JSON.parse(localStorage.getItem(this.cacheKey()) || 'null'); } catch (e) {}
      if (c && c.me) { this.S = c; this.shell(); this.route(); this.sync(true); return; }
      try { const r = await Api.call('bootstrap'); this.S = r; this.ingest(r); this.shell(); this.route(); return; } catch (e) { Api.setToken(''); }
    }
    this.loginView();
  },

  logout(silent, msg) {
    if (!silent) Api.call('logout').catch(() => {});
    Api.setToken(''); localStorage.removeItem(this.cacheKey()); this.S = null; this.shellOn = false; location.hash = '';
    this.loginView(msg);
  },

  // ---------------- Login ----------------
  async loginView(msg) {
    document.title = 'Masuk — Surat Masuk Digital';
    let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('smd_cfg') || '{}'); } catch (e) {}
    $('#app').innerHTML = '<div class="lg-wrap"><div class="lg-card"><div class="lg">' + ic('logo') + '</div><h1>SURAT MASUK DIGITAL</h1><div class="mu sm" id="lgnama">' + esc(cfg.nama || 'Sistem Disposisi') + ' • Sistem Disposisi</div><hr><b>Masuk ke Aplikasi</b>' +
      '<div style="margin:16px 0 8px;min-height:44px;display:grid;place-items:center" id="gbtn"><div class="skel" style="width:300px;height:40px"></div></div><div class="mu sm">Gunakan email yang terdaftar oleh Admin</div>' +
      '<div class="err ' + (msg ? '' : 'hide') + '" id="lgerr">' + ic('alert') + '<div style="flex:1" id="lgmsg">' + esc(msg || '') + '</div></div>' +
      '<div style="margin-top:16px"><button class="lnk mu xs" data-act="darurat">Akses darurat Admin</button></div>' +
      '<form id="fdar" class="hide" style="text-align:left;margin-top:8px"><div class="fld"><label>Username</label><input class="in" name="u" autocomplete="username"></div><div class="fld"><label>Sandi darurat</label><input class="in" type="password" name="p" autocomplete="current-password"></div><button class="btn pri" style="width:100%">Masuk darurat</button></form></div></div>';
    $('#fdar').addEventListener('submit', async e => { e.preventDefault(); const f = e.target; await this.doLogin('loginDarurat', { user: f.u.value, pass: f.p.value }); });
    try {
      const c = await Api.call('authConfig'); localStorage.setItem('smd_cfg', JSON.stringify({ nama: c.nama })); const n = $('#lgnama'); if (n) n.textContent = c.nama + ' • Sistem Disposisi';
      if (!c.googleClientId) { $('#gbtn').innerHTML = '<div class="note wn" style="text-align:left">Login Google belum dikonfigurasi. Admin dapat memakai akses darurat di bawah.</div>'; return; }
      await loadScript('https://accounts.google.com/gsi/client');
      google.accounts.id.initialize({ client_id: c.googleClientId, callback: r => this.doLogin('loginGoogle', { idToken: r.credential }), ux_mode: 'popup' });
      $('#gbtn').innerHTML = ''; google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'rectangular', width: 320, locale: 'id' });
    } catch (e) { $('#gbtn').innerHTML = '<div class="note dg" style="text-align:left">' + esc(e.message) + '</div>'; }
  },
  async doLogin(action, data) {
    const er = $('#lgerr');
    try {
      $('#gbtn') && ($('#gbtn').style.opacity = .4);
      const r = await Api.call(action, data); Api.setToken(r.token);
      const b = await Api.call('bootstrap'); this.S = b; this.lastSync = Date.now(); this.ingest(b);
      location.hash = '#/dashboard'; this.shell(); this.route();
    } catch (e) { $('#gbtn') && ($('#gbtn').style.opacity = 1); if (er) { er.classList.remove('hide'); $('#lgmsg').textContent = e.message; } }
  },

  // ---------------- Shell ----------------
  shell() {
    this.shellOn = true; const me = this.S.me, rk = RK[me.role];
    const nav = NAV.filter(n => n.r.indexOf(rk) >= 0).map(n => '<a href="#/' + n.k + '" data-nav="' + n.k + '">' + ic(n.i) + '<span>' + n.t + '</span><span class="cnt hide" data-cnt="' + n.k + '"></span></a>').join('');
    $('#app').innerHTML = '<aside class="side" id="side"><div class="brand"><div class="lg">' + ic('logo') + '</div><div><b>SURAT MASUK DIGITAL</b><small id="snama"></small></div></div><nav class="nav">' + nav + '</nav>' +
      '<div class="bot"><button class="hide" id="pwabtn" data-act="pasang" style="margin-bottom:4px">' + ic('download') + '<span>Pasang Aplikasi</span></button><button data-act="logout">' + ic('logout') + '<span>Keluar</span></button></div></aside>' +
      '<div class="scrim hide" id="scrim" data-act="menu"></div>' +
      '<div class="main"><header class="top"><button class="burger" data-act="menu" aria-label="Menu">' + ic('menu') + '</button><h1 id="ttl">Dashboard</h1><span class="sync" id="sdot" title="Status sinkronisasi"></span>' +
      '<button class="burger" style="display:block" data-act="segarkan" aria-label="Segarkan" title="Segarkan data">' + ic('refresh') + '</button><button class="burger" style="display:block;position:relative" data-act="bell" aria-label="Surat baru">' + ic('bell') + '<span id="bdot" class="hide" style="position:absolute;top:4px;right:4px;width:8px;height:8px;border-radius:50%;background:#DC2626"></span></button>' +
      '<div class="me"><div><b>' + esc(me.nama) + '</b><small>' + esc(me.jabatan || me.role) + '</small></div><div class="av">' + esc(inisial(me.nama)) + '</div></div></header><main class="page" id="pg"></main></div>';
    this.navCounts();
    if (this.pwa) $('#pwabtn').classList.remove('hide');
  },
  navCounts() {
    const n = (this.S.settings || {}).NAMA_SEKOLAH; const s = $('#snama'); if (s) s.textContent = 'Sistem Disposisi • ' + (n || '');
    NAV.forEach(x => { const e = $('[data-cnt="' + x.k + '"]'); if (!e || !x.cnt) return; const c = x.cnt(); e.textContent = c; e.classList.toggle('hide', !c); });
    const baru = (this.S.surat || []).filter(s => s.sb === 'Baru').length; const b = $('#bdot'); if (b) b.classList.toggle('hide', !baru);
  },

  // ---------------- Router ----------------
  parse() { const h = (location.hash || '#/dashboard').replace(/^#\/?/, '').split('/'); return { p: h[0] || 'dashboard', a: decodeURIComponent(h[1] || '') }; },
  route() {
    if (!this.shellOn) return; const { p, a } = this.parse(), rk = this.role();
    const nv = NAV.filter(n => n.k === p)[0];
    const sub = ['keputusan'].indexOf(p) >= 0;
    if (!nv && !sub) { location.hash = '#/dashboard'; return; }
    if (nv && nv.r.indexOf(rk) < 0) { location.hash = '#/dashboard'; return; }
    if (p === 'keputusan' && rk !== 'P') { location.hash = '#/surat'; return; }
    this.cur = { p, a }; $$('[data-nav]').forEach(e => e.classList.toggle('on', e.dataset.nav === (sub ? 'surat' : p)));
    $('#side').classList.remove('open'); $('#scrim').classList.add('hide');
    this.draw(); window.scrollTo(0, 0);
  },
  draw() {
    const { p, a } = this.cur, v = V[p]; if (!v) return;
    const out = v(a); $('#ttl').textContent = out.title; document.title = out.title + ' — Surat Masuk Digital';
    $('#pg').innerHTML = out.html; if (out.mount) out.mount();
  },
  rerender() {
    if (!this.cur) return;
    if ($('.modal') || $('.drawer')) { this.dirty = true; return; }   // ditunda sampai modal/drawer ditutup
    const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && $('#pg').contains(ae)) return;
    if (['keputusan'].indexOf(this.cur.p) >= 0 || (this.cur.p === 'distribusi' && this.cur.a) || (this.cur.p === 'disposisi-masuk' && this.cur.a)) return;
    const y = window.scrollY; this.draw(); window.scrollTo(0, y);
  }
};

A.menu = () => { $('#side').classList.toggle('open'); $('#scrim').classList.toggle('hide'); };
A.logout = async () => { if (await confirmBox('Keluar dari aplikasi?', 'Keluar')) App.logout(); };
A.bell = () => { App.ui.surat.tab = 'baru'; location.hash = '#/surat'; };
A.segarkan = async el => { el.style.opacity = .4; await App.sync(App.role() === 'A' ? 'fresh' : true); el.style.opacity = 1; toast('Data diperbarui.', 'o'); };
A.darurat = () => $('#fdar').classList.toggle('hide');
A.pasang = async () => { if (App.pwa) { App.pwa.prompt(); } else toast('Gunakan menu browser → "Tambahkan ke Layar Utama".'); };

/** Panggil aksi tulis; sertakan data segar (res.boot) dari server. */
async function tulis(action, data, pesan) {
  const r = await Api.call(action, data);
  if (r.boot) { r.boot.changed = true; App.lastSync = Date.now(); App.ingest(r.boot); }
  if (pesan !== false && (pesan || r.message)) toast(pesan || r.message, 'o');
  return r;
}
/** Tandai baca/belum dibaca: UI berubah seketika (optimistis), server menyusul. */
async function tandaiBaca(id, status) {
  const s = (App.S.surat || []).filter(x => x.id === id)[0]; if (!s || s.sb === status) return;
  const lama = { sb: s.sb, sbw: s.sbw }; s.sb = status; s.sbw = status === 'Sudah Dibaca' ? new Date().toISOString().slice(0, 19).replace('T', ' ') : '';
  App.navCounts(); App.rerender();
  try { const r = await Api.call('bacaTandai', { id, status }); if (r.dv && App.S.dv) App.S.dv = App.S.dv.split('|')[0] + '|' + r.dv.split('|')[1]; localStorage.setItem(App.cacheKey(), JSON.stringify(App.S)); }
  catch (e) { s.sb = lama.sb; s.sbw = lama.sbw; App.navCounts(); App.rerender(); toast('Gagal menyimpan status baca: ' + e.message, 'e'); }
}
const V = {}; // tampilan: V.nama(param) → {title, html, mount}
