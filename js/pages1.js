/* pages1.js — Dashboard, Surat Masuk, Keputusan */
const prevUrl = fid => 'https://drive.google.com/file/d/' + fid + '/preview';
const dlUrl = fid => 'https://drive.google.com/uc?export=download&id=' + fid;
const viewUrl = fid => 'https://drive.google.com/file/d/' + fid + '/view';
const suratById = id => (App.S.surat || []).filter(s => s.id === id)[0];
const dispById = id => (App.S.disposisi || []).filter(d => d.id === id)[0];
const dispBySurat = id => (App.S.disposisi || []).filter(d => d.idSurat === id)[0];
const semuaSelesai = d => d.penerima.length > 0 && d.penerima.every(p => p.status === 'Selesai');
const telat = d => d.status === 'Terdistribusi' && !semuaSelesai(d) && d.batas && d.batas < hariIni() && d.penerima.some(p => p.status !== 'Selesai');

function stats() {
  const S = App.S, ds = S.disposisi || [], dist = ds.filter(d => d.status === 'Terdistribusi');
  const selesai = dist.filter(semuaSelesai), aktif = dist.filter(d => !semuaSelesai(d));
  return { surat: (S.surat || []).length, baru: (S.surat || []).filter(s => s.sb === 'Baru').length, menunggu: ds.filter(d => d.status === 'Menunggu Distribusi').length, dist, selesai, aktif, telat: dist.filter(telat) };
}

// ======================= DASHBOARD =======================
V.dashboard = () => {
  const st = stats(), rk = App.role(), S = App.S, isR = rk === 'R';
  const kp = isR ? [
    ['clip', 'Disposisi Masuk', st.dist.length, 'in', 'disposisi-masuk', ''], ['mailopen', 'Belum Dibaca', st.dist.filter(d => d.penerima[0].status === 'Belum Dibaca').length, 'dg', 'disposisi-masuk', 'Belum Dibaca'],
    ['eye', 'Sedang Ditindaklanjuti', st.aktif.length, 'wn', 'disposisi-masuk', 'aktif'], ['check', 'Selesai', st.selesai.length, 'ok', 'disposisi-masuk', 'Selesai'],
    ['alert', 'Melewati Batas Waktu', st.telat.length, 'dg', 'disposisi-masuk', 'telat'], ['inbox', 'Surat Baru', st.baru, 'in', 'surat', '']
  ] : [
    ['inbox', 'Total Surat', st.surat, 'in', 'surat', ''], ['mailopen', 'Surat Baru', st.baru, 'in', 'surat', ''], ['clip', 'Menunggu Distribusi', st.menunggu, 'wn', rk === 'A' ? 'distribusi' : 'riwayat', ''],
    ['send', 'Disposisi Aktif', st.aktif.length, 'in', 'riwayat', 'aktif'], ['check', 'Disposisi Selesai', st.selesai.length, 'ok', 'riwayat', 'Selesai'], ['alert', 'Melewati Batas Waktu', st.telat.length, 'dg', 'riwayat', 'telat']
  ];
  const warna = { in: ['#DBEAFE', '#1D4ED8'], wn: ['#FEF9C3', '#854D0E'], ok: ['#DCFCE7', '#166534'], dg: ['#FEE2E2', '#991B1B'] };
  const kpis = kp.map(k => '<div class="card kpi" data-act="kpi" data-to="' + k[4] + '" data-f="' + k[5] + '"><div class="ik" style="background:' + warna[k[3]][0] + ';color:' + warna[k[3]][1] + '">' + ic(k[0]) + '</div><b>' + k[2] + '</b><span>' + k[1] + '</span></div>').join('');

  // surat per bulan (6 bulan terakhir)
  const now = new Date(), bl = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); bl.push({ k: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2), l: BLN[d.getMonth()], n: 0 }); }
  (S.surat || []).forEach(s => { const b = bl.filter(x => x.k === String(s.tgl).slice(0, 7))[0]; if (b) b.n++; });
  const mx = Math.max(1, ...bl.map(b => b.n));
  const bar = '<div class="bars">' + bl.map(b => '<div><em>' + b.n + '</em><i style="height:' + Math.round(b.n / mx * 160) + 'px"></i><span>' + b.l + '</span></div>').join('') + '</div>';
  // donut
  const tot = st.selesai.length + st.aktif.length, pc = tot ? st.selesai.length / tot : 0, C = 2 * Math.PI * 70;
  const donut = '<div class="donut"><svg width="170" height="170" viewBox="0 0 170 170"><circle cx="85" cy="85" r="70" fill="none" stroke="#E2E8F0" stroke-width="14"/>' + (pc > 0 ? '<circle cx="85" cy="85" r="70" fill="none" stroke="#166534" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + (C * pc).toFixed(1) + ' ' + C.toFixed(1) + '"/>' : '') + '</svg><div><b>' + tot + '</b><span class="mu xs">Total</span></div></div>' +
    '<div class="sm" style="display:grid;gap:6px"><div style="display:flex;justify-content:space-between"><span>🟢 Selesai</span><b>' + st.selesai.length + ' (' + Math.round(pc * 100) + '%)</b></div><div style="display:flex;justify-content:space-between"><span>⚪ Belum Selesai</span><b>' + st.aktif.length + ' (' + (tot ? 100 - Math.round(pc * 100) : 0) + '%)</b></div></div>';
  // beban per jabatan
  const jb = {}; ['Wakasek Kurikulum', 'Wakasek Sarpras', 'Wakasek Humas', 'Wakasek Kesiswaan', 'Kepala Tata Usaha'].forEach(j => { jb[j] = 0; });
  st.dist.forEach(d => d.penerima.forEach(p => { if (jb[p.jabatan] !== undefined) jb[p.jabatan]++; }));
  const mj = Math.max(1, ...Object.values(jb));
  const beban = Object.keys(jb).map(j => '<div class="hb"><span>' + j + '</span><div class="tr"><i style="width:' + Math.round(jb[j] / mj * 100) + '%"></i></div><b>' + jb[j] + '</b></div>').join('');

  const terbaru = (S.surat || []).slice(0, 5).map(s => '<tr><td><button class="t ' + (s.sb === 'Baru' ? '' : 'rd') + '" data-act="buka" data-id="' + s.id + '">' + esc(s.judul) + '</button><div class="xs mu">' + esc(s.asal || '') + '</div></td><td class="sm">' + tgl(s.tgl) + '</td><td>' + badge('sb', s.sb) + '</td></tr>').join('') || '<tr><td colspan="3" class="empty">Belum ada surat.</td></tr>';
  let kanan = '', jdl = '', lnk = '';
  if (rk === 'A') { jdl = 'Disposisi Menunggu Distribusi'; lnk = 'distribusi'; kanan = (S.disposisi || []).filter(d => d.status === 'Menunggu Distribusi').slice(0, 5).map(d => { const s = suratById(d.idSurat) || {}; return '<tr><td><a href="#/distribusi/' + d.id + '" class="b">' + esc(s.judul) + '</a></td><td>' + badge('kep', d.keputusan) + '</td><td>' + badge('pri', d.prioritas) + '</td></tr>'; }).join(''); }
  else if (rk === 'P') { jdl = 'Surat Menunggu Keputusan'; lnk = 'surat'; kanan = (S.surat || []).filter(s => s.sd === 'Belum').slice(0, 5).map(s => '<tr><td><a href="#/keputusan/' + s.id + '" class="b">' + esc(s.judul) + '</a><div class="xs mu">' + tgl(s.tgl) + '</div></td><td>' + badge('sb', s.sb) + '</td><td class="act"><a href="#/keputusan/' + s.id + '">Putuskan</a></td></tr>').join(''); }
  else { jdl = 'Disposisi Terbaru'; lnk = 'disposisi-masuk'; kanan = st.dist.slice(0, 5).map(d => { const s = suratById(d.idSurat) || {}; return '<tr><td><a href="#/disposisi-masuk/' + d.id + '" class="b">' + esc(s.judul) + '</a></td><td>' + badge('pri', d.prioritas) + '</td><td>' + badge('tl', d.penerima[0].status) + '</td></tr>'; }).join(''); }
  kanan = kanan || '<tr><td colspan="3" class="empty">Tidak ada data.</td></tr>';
  const charts = isR ? '' : '<div class="grid g12" style="margin-top:16px"><div class="card cp"><div style="display:flex;justify-content:space-between"><div><h3>Surat Masuk per Bulan</h3><div class="mu sm">6 bulan terakhir</div></div><span class="bd b-in">' + now.getFullYear() + '</span></div>' + bar + '</div><div class="card cp"><h3>Disposisi Selesai vs Belum</h3><div class="mu sm">Akumulasi status penyelesaian</div>' + donut + '</div></div>' +
    '<div class="card cp" style="margin-top:16px"><h3>Beban Disposisi per Jabatan</h3><div class="mu sm">Distribusi disposisi pada 5 unit tujuan</div>' + beban + '</div>';
  return {
    title: 'Dashboard', html: '<div class="grid g6">' + kpis + '</div>' + charts +
      '<div class="grid g2e" style="margin-top:16px"><div class="card"><div class="cp" style="display:flex;justify-content:space-between"><h3>Surat Terbaru</h3><a href="#/surat" class="b">Lihat Semua</a></div><div class="tw"><table><thead><tr><th>Judul</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>' + terbaru + '</tbody></table></div></div>' +
      '<div class="card"><div class="cp" style="display:flex;justify-content:space-between"><h3>' + jdl + '</h3><a href="#/' + lnk + '" class="b">Lihat Semua</a></div><div class="tw"><table><thead><tr><th>Surat</th><th>Keterangan</th><th></th></tr></thead><tbody>' + kanan + '</tbody></table></div></div></div>'
  };
};
A.kpi = el => {
  const to = el.dataset.to, f = el.dataset.f;
  if (to === 'riwayat') { App.ui.riw = { q: '', st: f, pri: '', page: 1 }; }
  if (to === 'disposisi-masuk') { App.ui.dm = { st: f, page: 1 }; }
  if (to === 'surat') { App.ui.surat = { tab: 'baru', q: '', from: '', to: '', sd: '', page: 1 }; if (el.querySelector('span').textContent === 'Total Surat') App.ui.surat.tab = 'semua'; }
  location.hash = '#/' + to;
};

// ======================= SURAT MASUK =======================
const PER = 10;
function filtSurat() {
  const u = App.ui.surat, q = u.q.toLowerCase();
  return (App.S.surat || []).filter(s => {
    if (u.tab === 'baru' && s.sb !== 'Baru') return false; if (u.tab === 'dibaca' && s.sb !== 'Sudah Dibaca') return false;
    if (q && (s.judul + ' ' + s.nomor + ' ' + s.asal).toLowerCase().indexOf(q) < 0) return false;
    const t = String(s.tgl).slice(0, 10); if (u.from && t < u.from) return false; if (u.to && t > u.to) return false;
    if (u.sd && s.sd !== u.sd) return false; return true;
  });
}
function pagin(total, page, act) {
  const n = Math.max(1, Math.ceil(total / PER)); let b = '';
  for (let i = 1; i <= n; i++) if (n <= 7 || Math.abs(i - page) <= 2 || i === 1 || i === n) b += '<button class="' + (i === page ? 'on' : '') + '" data-act="' + act + '" data-p="' + i + '">' + i + '</button>'; else if (b.slice(-3) !== '…') b += '<span>…</span>';
  const a = (page - 1) * PER + 1, z = Math.min(total, page * PER);
  return '<div class="pg"><span class="mu sm">' + (total ? 'Menampilkan <b>' + a + '–' + z + '</b> dari <b>' + total + '</b>' : 'Tidak ada data') + '</span><div class="n"><button data-act="' + act + '" data-p="' + Math.max(1, page - 1) + '" aria-label="Sebelumnya">' + ic('chevl') + '</button>' + b + '<button data-act="' + act + '" data-p="' + Math.min(n, page + 1) + '" aria-label="Berikutnya">' + ic('chevr') + '</button></div></div>';
}
function listSurat() {
  const u = App.ui.surat, rows = filtSurat(), rk = App.role(); const n = Math.max(1, Math.ceil(rows.length / PER)); if (u.page > n) u.page = n;
  const sl = rows.slice((u.page - 1) * PER, u.page * PER);
  if (!rows.length) return '<div class="empty">Tidak ada surat pada tampilan ini.</div>';
  const aksi = s => '<button class="lnk" data-act="buka" data-id="' + s.id + '">Buka</button>' + (rk === 'A' ? '<button class="lnk mu" data-act="suratForm" data-id="' + s.id + '">Edit</button><button class="lnk dg" data-act="suratHapus" data-id="' + s.id + '">Hapus</button>' : '') + (rk === 'P' && s.sd === 'Belum' ? '<a class="lnk" href="#/keputusan/' + s.id + '">Putuskan</a>' : '');
  const tbl = '<div class="tw desk"><table><thead><tr><th>No</th><th>Judul Surat</th><th>Tanggal Masuk</th><th>Status Baca</th><th>Status Disposisi</th><th class="act">Aksi</th></tr></thead><tbody>' +
    sl.map((s, i) => '<tr><td>' + ((u.page - 1) * PER + i + 1) + '</td><td><button class="t ' + (s.sb === 'Baru' ? '' : 'rd') + '" data-act="buka" data-id="' + s.id + '">' + esc(s.judul) + '</button><div class="xs mu">' + esc([s.nomor && 'No. ' + s.nomor, s.asal].filter(Boolean).join(' • ')) + '</div></td><td class="sm">' + tgl(s.tgl) + '</td><td>' + badge('sb', s.sb) + '</td><td>' + badge('sd', s.sd) + '</td><td class="act">' + aksi(s) + '</td></tr>').join('') + '</tbody></table></div>';
  const cds = '<div class="cards">' + sl.map(s => '<div class="mc"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + badge('sb', s.sb) + badge('sd', s.sd) + '<span class="mu xs" style="margin-left:auto">' + tgl(s.tgl) + '</span></div><button class="tt" data-act="buka" data-id="' + s.id + '">' + esc(s.judul) + '</button><div class="mu sm">' + esc([s.asal, s.nomor && 'No. ' + s.nomor].filter(Boolean).join(' • ')) + '</div><div class="bt"><button class="btn pri" data-act="buka" data-id="' + s.id + '">Buka ' + ic('chevr') + '</button>' + (rk === 'A' ? '<button class="btn" data-act="suratForm" data-id="' + s.id + '">Edit</button>' : '') + (rk === 'P' && s.sd === 'Belum' ? '<a class="btn" href="#/keputusan/' + s.id + '">Putuskan</a>' : '') + '</div></div>').join('') + '</div>';
  return tbl + cds + pagin(rows.length, u.page, 'sPage');
}
V.surat = () => {
  const u = App.ui.surat, all = App.S.surat || [], nb = all.filter(s => s.sb === 'Baru').length, nd = all.length - nb, rk = App.role();
  return {
    title: 'Surat Masuk', html: '<div class="ph"><div><h2>Surat Masuk</h2><p>' + (rk === 'R' ? 'Surat yang didisposisikan kepada Anda.' : 'Kelola arsip surat masuk, status pembacaan, dan distribusi disposisi sekolah.') + '</p></div>' + (rk === 'A' ? '<button class="btn pri" data-act="suratForm">' + ic('plus') + ' Tambah Surat</button>' : '') + '</div>' +
      '<div class="tabs" id="stabs"><button data-act="sTab" data-t="baru" class="' + (u.tab === 'baru' ? 'on' : '') + '">Surat Baru (' + nb + ')</button><button data-act="sTab" data-t="dibaca" class="' + (u.tab === 'dibaca' ? 'on' : '') + '">Surat Sudah Dibaca (' + nd + ')</button><button data-act="sTab" data-t="semua" class="' + (u.tab === 'semua' ? 'on' : '') + '">Semua</button></div>' +
      '<div class="card"><div class="fl"><div class="sr">' + ic('search') + '<input class="in" id="sq" placeholder="Cari judul, nomor, atau asal surat…" value="' + esc(u.q) + '" data-inp="sFilt"></div><input class="in" type="date" id="sf" value="' + u.from + '" data-chg="sFilt" title="Dari tanggal"><input class="in" type="date" id="st" value="' + u.to + '" data-chg="sFilt" title="Sampai tanggal"><select class="in" id="ssd" data-chg="sFilt"><option value="">Status Disposisi: Semua</option>' + ['Belum', 'Menunggu Distribusi', 'Terdistribusi'].map(x => '<option ' + (u.sd === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></div><div id="sl">' + listSurat() + '</div></div>'
  };
};
const redrawSurat = () => { const e = $('#sl'); if (e) e.innerHTML = listSurat(); };
A.sFilt = debounce(() => { const u = App.ui.surat; u.q = $('#sq').value; u.from = $('#sf').value; u.to = $('#st').value; u.sd = $('#ssd').value; u.page = 1; redrawSurat(); }, 200);
A.sTab = el => { App.ui.surat.tab = el.dataset.t; App.ui.surat.page = 1; App.draw(); };
A.sPage = el => { App.ui.surat.page = +el.dataset.p; redrawSurat(); window.scrollTo(0, 0); };

// ---- Preview drawer (live preview + download) ----
A.buka = el => bukaSurat(el.dataset.id);
function bukaSurat(id) {
  const s = suratById(id); if (!s) return; const rk = App.role(), d = dispBySurat(id);
  $$('.drawer,.scrim.dr').forEach(e => e.remove());
  const sc = document.createElement('div'); sc.className = 'scrim dr'; sc.style.zIndex = 55; document.body.appendChild(sc);
  const dr = document.createElement('aside'); dr.className = 'drawer'; document.body.appendChild(dr);
  const tutup = () => { dr.remove(); sc.remove(); document.removeEventListener('keydown', esk); }, esk = e => { if (e.key === 'Escape') tutup(); };
  document.addEventListener('keydown', esk); sc.onclick = tutup;
  let aksiD = '';
  if (rk === 'P' && (!d || d.status === 'Menunggu Distribusi')) aksiD = '<a class="btn pri" href="#/keputusan/' + id + '" data-close>' + ic('send') + ' ' + (d ? 'Ubah Disposisi' : 'Beri Disposisi') + '</a>';
  if (rk === 'A' && d && d.status === 'Menunggu Distribusi') aksiD = '<a class="btn pri" href="#/distribusi/' + d.id + '" data-close>' + ic('send') + ' Proses Distribusi</a>';
  if (rk === 'R' && d) aksiD = '<a class="btn pri" href="#/disposisi-masuk/' + d.id + '" data-close>' + ic('clip') + ' Lihat Disposisi</a>';
  const isi = () => {
    dr.innerHTML = '<div class="dh"><h3>' + esc(s.judul) + '</h3>' + badge('sb', s.sb, s.sb === 'Baru' ? 'Baru' : 'Sudah Dibaca') + '<button class="btn sm" data-x aria-label="Tutup">' + ic('x') + '</button></div>' +
      '<div class="db"><iframe src="' + prevUrl(s.fid) + '" title="Pratinjau surat" loading="eager" allow="autoplay"></iframe><div class="hint">Pratinjau tidak tampil? Gunakan <b>Buka di Tab Baru</b>. Berkas harus berbagi "Siapa saja dengan tautan".</div></div>' +
      '<div class="df"><div class="m"><span>Tanggal masuk: <b>' + tgl(s.tgl) + '</b></span><span>Diinput oleh: <b>' + esc(s.oleh) + '</b></span><span>Status disposisi: ' + badge('sd', s.sd) + '</span></div>' +
      '<div class="bt"><a class="btn" href="' + dlUrl(s.fid) + '" target="_blank" rel="noopener">' + ic('download') + ' Download</a><a class="btn" href="' + viewUrl(s.fid) + '" target="_blank" rel="noopener">' + ic('external') + ' Buka di Tab Baru</a><button class="btn" data-tg>' + ic('mailopen') + ' ' + (s.sb === 'Baru' ? 'Tandai Dibaca' : 'Tandai Belum Dibaca') + '</button><span class="sp"></span><button class="btn" data-x>Tutup</button>' + aksiD + '</div></div>';
  };
  isi();
  dr.addEventListener('click', e => { if (e.target.closest('[data-x],[data-close]')) tutup(); const t = e.target.closest('[data-tg]'); if (t) { tandaiBaca(id, s.sb === 'Baru' ? 'Sudah Dibaca' : 'Baru').then(isi); isi(); } });
  if (s.sb === 'Baru') { tandaiBaca(id, 'Sudah Dibaca'); setTimeout(isi, 0); }
}

// ---- Tambah / edit surat (Admin) ----
A.suratForm = el => {
  const s = el && el.dataset.id ? suratById(el.dataset.id) : null;
  const m = openModal('<h3>' + (s ? 'Edit Surat' : 'Tambah Surat') + '</h3>' + (s ? '' : '<div class="tabs" id="ft"><button type="button" class="on" data-m="link">Tempel Tautan Drive</button><button type="button" data-m="up">Unggah Berkas</button></div>') +
    '<form id="fs">' + (s ? '' : '<div id="m-link"><div class="fld"><label>Tautan Google Drive *</label><input class="in" name="link" placeholder="https://drive.google.com/file/d/…/view" ></div></div><div id="m-up" class="hide"><div class="fld"><label>Berkas surat (PDF/gambar/Word, maks. 8 MB) *</label><input class="in" type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"></div></div>') +
    '<div class="fld"><label>Judul hyperlink *</label><input class="in" name="judul" required maxlength="200" value="' + esc(s ? s.judul : '') + '" placeholder="mis. Undangan Rapat Koordinasi Kurikulum 2026"></div>' +
    '<div class="row2"><div class="fld"><label>Nomor surat</label><input class="in" name="nomor" value="' + esc(s ? s.nomor : '') + '"></div><div class="fld"><label>Tanggal surat</label><input class="in" type="date" name="tglSurat" value="' + esc(s ? s.tglSurat : '') + '"></div></div>' +
    '<div class="fld"><label>Asal surat</label><input class="in" name="asal" value="' + esc(s ? s.asal : '') + '" placeholder="mis. Dinas Pendidikan"></div>' +
    '<div class="mf"><button type="button" class="btn" data-x>Batal</button><button class="btn pri" id="fsb">' + ic('check') + ' Simpan</button></div></form>');
  let mode = 'link';
  m.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) m.remove();
    const t = e.target.closest('#ft [data-m]'); if (t) { mode = t.dataset.m; $$('#ft button', m).forEach(b => b.classList.toggle('on', b === t)); $('#m-link', m).classList.toggle('hide', mode !== 'link'); $('#m-up', m).classList.toggle('hide', mode !== 'up'); }
  });
  $('#fs', m).addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, b = $('#fsb', m), d = { judul: f.judul.value.trim(), nomor: f.nomor.value.trim(), asal: f.asal.value.trim(), tglSurat: f.tglSurat.value };
    try {
      b.disabled = true; b.textContent = 'Menyimpan…';
      if (s) { d.id = s.id; await tulis('suratEdit', d); }
      else if (mode === 'link') {
        d.link = f.link.value.trim(); if (!d.link) throw new Error('Tempel tautan Google Drive.');
        let r = await tulis('suratAdd', d, false);
        if (r.duplicate) { if (!await confirmBox(r.message, 'Tetap simpan')) { b.disabled = false; b.textContent = 'Simpan'; return; } d.force = true; r = await tulis('suratAdd', d, false); }
        if (r.success) toast(r.message, 'o');
      } else {
        const fl = f.file.files[0]; if (!fl) throw new Error('Pilih berkas yang akan diunggah.'); if (fl.size > 8 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 8 MB.');
        Object.assign(d, { nama: fl.name, mime: fl.type, b64: await fileB64(fl) }); b.textContent = 'Mengunggah…'; await tulis('suratUpload', d);
      }
      m.remove();
    } catch (er) { toast(er.message, 'e'); b.disabled = false; b.innerHTML = ic('check') + ' Simpan'; }
  });
};
A.suratHapus = async el => {
  const s = suratById(el.dataset.id); if (!s) return;
  if (!await confirmBox('Hapus surat "' + s.judul + '"? Tindakan ini tidak dapat dibatalkan.', 'Hapus', true)) return;
  try { await tulis('suratDelete', { id: s.id }); } catch (e) { toast(e.message, 'e'); }
};

// ======================= KEPUTUSAN (Pimpinan) =======================
const JAB = ['Wakasek Kurikulum', 'Wakasek Sarpras', 'Wakasek Humas', 'Wakasek Kesiswaan', 'Kepala Tata Usaha'];
V.keputusan = id => {
  const s = suratById(id); if (!s) return { title: 'Keputusan Disposisi', html: '<div class="empty">Surat tidak ditemukan.</div>' };
  const d = dispBySurat(id), kunci = d && d.status !== 'Menunggu Distribusi', k = d ? d.keputusan : 'ACC';
  return {
    title: 'Keputusan Disposisi', html: '<div class="crumb"><a href="#/surat">Surat Masuk</a> › Keputusan Disposisi</div><div class="ph"><div><h2>Form Keputusan Disposisi</h2><p>Tinjau dokumen surat masuk dan tentukan arahan disposisi untuk ditindaklanjuti.</p></div>' + badge('sd', d ? d.status : 'Belum', d ? d.status : 'Menunggu Keputusan').replace('b-nu', 'b-wn') + '</div>' +
      (kunci ? '<div class="note wn" style="margin-bottom:16px">' + ic('lock') + '<div>Disposisi ini sudah didistribusikan oleh Admin sehingga keputusan tidak dapat diubah lagi.</div></div>' : '') +
      '<div class="split"><div class="card cp"><h3>' + esc(s.judul) + '</h3><div class="row2" style="margin:12px 0"><div><div class="xs mu">NOMOR SURAT</div><b>' + esc(s.nomor || '-') + '</b></div><div><div class="xs mu">DARI</div><b>' + esc(s.asal || '-') + '</b></div></div><div class="pv"><iframe src="' + prevUrl(s.fid) + '" title="Pratinjau"></iframe></div><div style="margin-top:10px;display:flex;gap:8px"><a class="btn sm" target="_blank" rel="noopener" href="' + dlUrl(s.fid) + '">' + ic('download') + ' Download</a><a class="btn sm" target="_blank" rel="noopener" href="' + viewUrl(s.fid) + '">' + ic('external') + ' Buka di Tab Baru</a></div></div>' +
      '<form class="card cp" id="fk"><fieldset style="border:0;padding:0;margin:0" ' + (kunci ? 'disabled' : '') + '><div class="fld"><label>Keputusan Pimpinan</label><div class="row2">' +
      ['ACC|Setujui langsung untuk diproses', 'ACC dengan Catatan|Setujui dengan instruksi khusus'].map(x => { const [v, t] = x.split('|'); return '<label class="opt ' + (k === v ? 'on' : '') + '"><input type="radio" name="kep" value="' + v + '" ' + (k === v ? 'checked' : '') + ' data-chg="kRad"><span><b>' + v + '</b><small>' + t + '</small></span></label>'; }).join('') + '</div></div>' +
      '<div class="fld"><label>Catatan / Instruksi Kepala Sekolah</label><textarea class="in" name="cat" rows="4" placeholder="Tuliskan arahan atau instruksi tindak lanjut…">' + esc(d ? d.catatan : '') + '</textarea><small>Wajib diisi jika memilih ACC dengan Catatan</small></div>' +
      '<div class="fld"><div style="display:flex;justify-content:space-between"><label>Tandai Tujuan Dokumen (catatan arsip)</label><button type="button" class="lnk" data-act="kSemua">Pilih semua</button></div><div class="row2">' + JAB.map(j => '<label class="chk ' + (d && d.tujuanDitandai.indexOf(j) >= 0 ? 'on' : '') + '"><input type="checkbox" name="tuj" value="' + j + '" ' + (d && d.tujuanDitandai.indexOf(j) >= 0 ? 'checked' : '') + ' data-chg="kChk"> ' + j + '</label>').join('') + '</div></div>' +
      '<div class="row2"><div class="fld"><label>Prioritas</label>' + PRIORITAS_HTML(d ? d.prioritas : 'Biasa') + '</div><div class="fld"><label>Batas Waktu</label><input class="in" type="date" name="batas" value="' + (d ? d.batas : '') + '"></div></div>' +
      '<div class="note">' + ic('info') + '<div>Disposisi akan diteruskan ke Admin/Staf TU untuk didistribusikan. Anda masih bisa mengubahnya sebelum didistribusikan.</div></div></fieldset>' +
      '<div class="mf"><a class="btn" href="#/surat">Batal</a><button class="btn pri" id="kb" ' + (kunci ? 'disabled' : '') + '>' + ic('send') + ' Kirim ke Admin/Staf TU</button></div></form></div>',
    mount: () => { $('#fk').addEventListener('submit', e => { e.preventDefault(); kirimKeputusan(id); }); }
  };
};
const PRIORITAS_HTML = p => '<div style="display:flex;gap:8px;flex-wrap:wrap">' + ['Biasa', 'Segera', 'Sangat Segera'].map(x => '<label class="opt ' + (p === x ? 'on' : '') + '" style="padding:8px 12px"><input type="radio" name="pri" value="' + x + '" ' + (p === x ? 'checked' : '') + ' data-chg="kRad"> ' + x + '</label>').join('') + '</div>';
A.kRad = el => { $$('input[name="' + el.name + '"]').forEach(r => r.closest('.opt').classList.toggle('on', r.checked)); };
A.kChk = el => el.closest('.chk').classList.toggle('on', el.checked);
A.kSemua = () => { const cs = $$('input[name="tuj"]'), semua = cs.every(c => c.checked); cs.forEach(c => { c.checked = !semua; A.kChk(c); }); };
async function kirimKeputusan(id) {
  const f = $('#fk'), b = $('#kb'); const d = { idSurat: id, keputusan: f.kep.value, catatan: f.cat.value.trim(), tujuan: $$('input[name="tuj"]:checked').map(x => x.value), prioritas: f.pri.value, batas: f.batas.value };
  if (d.keputusan === 'ACC dengan Catatan' && !d.catatan) { toast('Catatan wajib diisi untuk "ACC dengan Catatan".', 'e'); f.cat.focus(); return; }
  try { b.disabled = true; b.textContent = 'Mengirim…'; await tulis('dispSimpan', d); location.hash = '#/surat'; }
  catch (e) { toast(e.message, 'e'); b.disabled = false; b.innerHTML = ic('send') + ' Kirim ke Admin/Staf TU'; }
}
