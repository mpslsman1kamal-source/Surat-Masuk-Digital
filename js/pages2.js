/* pages2.js — Distribusi, Disposisi Masuk, Riwayat, Laporan, Pengguna */
const progres = d => { const n = d.penerima.length, s = d.penerima.filter(p => p.status === 'Selesai').length; return n ? s + '/' + n : '-'; };
const statusDisp = d => d.status !== 'Terdistribusi' ? d.status : semuaSelesai(d) ? 'Selesai' : telat(d) ? 'Terlambat' : 'Aktif';
const badgeSD = d => { const s = statusDisp(d); return '<span class="bd ' + ({ 'Menunggu Distribusi': 'b-wn', Selesai: 'b-ok', Terlambat: 'b-dg', Aktif: 'b-in' }[s]) + '">' + s + '</span>'; };
const kuotaSurat = id => { const s = suratById(id) || {}; return s; };

// ======================= DISTRIBUSI (Admin) =======================
V.distribusi = id => {
  if (id) return formDistribusi(id);
  const u = App.ui.dist, ds = (App.S.disposisi || []).filter(d => u.tab === 'menunggu' ? d.status === 'Menunggu Distribusi' : d.status === 'Terdistribusi').sort((a, b) => a.tgl < b.tgl ? 1 : -1);
  const nm = (App.S.disposisi || []).filter(d => d.status === 'Menunggu Distribusi').length, nt = (App.S.disposisi || []).length - nm;
  const n = Math.max(1, Math.ceil(ds.length / PER)); if (u.page > n) u.page = n; const sl = ds.slice((u.page - 1) * PER, u.page * PER);
  const rows = sl.map(d => { const s = kuotaSurat(d.idSurat); return '<tr><td><a class="b" href="#/' + (u.tab === 'menunggu' ? 'distribusi/' : 'riwayat/') + d.id + '">' + esc(s.judul) + '</a><div class="xs mu">' + esc([s.nomor && 'No. ' + s.nomor, s.asal].filter(Boolean).join(' • ')) + '</div></td><td>' + badge('kep', d.keputusan) + '</td><td>' + badge('pri', d.prioritas) + '</td><td class="sm">' + (d.batas ? tgl(d.batas) : '-') + '</td><td class="sm">' + tgl(d.tgl) + '</td><td class="act"><a class="btn sm ' + (u.tab === 'menunggu' ? 'pri' : '') + '" href="#/' + (u.tab === 'menunggu' ? 'distribusi/' : 'riwayat/') + d.id + '">' + (u.tab === 'menunggu' ? 'Proses' : 'Detail') + '</a></td></tr>'; }).join('');
  return {
    title: 'Distribusi Disposisi', html: '<div class="ph"><div><h2>Distribusi Disposisi</h2><p>Antrean disposisi dari Kepala Sekolah yang siap didistribusikan.</p></div></div>' +
      '<div class="tabs"><button class="' + (u.tab === 'menunggu' ? 'on' : '') + '" data-act="dTab" data-t="menunggu">Menunggu Distribusi (' + nm + ')</button><button class="' + (u.tab === 'selesai' ? 'on' : '') + '" data-act="dTab" data-t="selesai">Terdistribusi (' + nt + ')</button></div>' +
      '<div class="card">' + (ds.length ? '<div class="tw"><table><thead><tr><th>Surat</th><th>Keputusan</th><th>Prioritas</th><th>Batas Waktu</th><th>Diputuskan</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' + pagin(ds.length, u.page, 'dPage') : '<div class="empty">' + (u.tab === 'menunggu' ? 'Tidak ada disposisi yang menunggu distribusi. 🎉' : 'Belum ada disposisi terdistribusi.') + '</div>') + '</div>'
  };
};
A.dTab = el => { App.ui.dist.tab = el.dataset.t; App.ui.dist.page = 1; App.draw(); };
A.dPage = el => { App.ui.dist.page = +el.dataset.p; App.draw(); };

function formDistribusi(id) {
  const d = dispById(id); if (!d) return { title: 'Distribusi', html: '<div class="empty">Disposisi tidak ditemukan. <a href="#/distribusi">Kembali</a></div>' };
  const s = kuotaSurat(d.idSurat), ok = d.status === 'Menunggu Distribusi' && !d.memproses;
  return {
    title: 'Form Distribusi', html: '<div class="crumb"><a href="#/distribusi">Distribusi Disposisi</a> › Form Distribusi</div><div class="ph"><div><h2>Form Distribusi Disposisi</h2><p>' + esc((s.nomor ? 'No. ' + s.nomor + ' • ' : '') + s.judul) + '</p></div></div>' +
      (!ok ? '<div class="note wn" style="margin-bottom:16px">' + ic('lock') + '<div>' + (d.memproses ? 'Disposisi ini sedang diproses Admin lain.' : 'Disposisi ini sudah didistribusikan.') + ' <a href="#/riwayat/' + d.id + '">Lihat riwayat</a></div></div>' : '') +
      '<div class="split"><div class="card cp"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><div class="kpi" style="padding:10px;cursor:default;background:#EFF6FF;border-radius:10px;color:var(--pri)">' + ic('file') + '</div><div><b>' + esc(s.judul) + '</b><div class="xs mu">' + esc(s.asal || '') + '</div></div></div><div style="display:flex;gap:8px;margin-bottom:12px"><a class="btn sm" target="_blank" rel="noopener" href="' + dlUrl(s.fid) + '">' + ic('download') + ' Download Surat</a><a class="btn sm" target="_blank" rel="noopener" href="' + viewUrl(s.fid) + '">' + ic('external') + ' Buka di Tab Baru</a></div><div class="pv"><iframe src="' + prevUrl(s.fid) + '" title="Pratinjau"></iframe></div></div>' +
      '<div style="display:grid;gap:16px"><div class="card cp"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><h3>Keputusan Kepala Sekolah</h3>' + badge('kep', d.keputusan) + '</div>' + (d.catatan ? '<div class="q">“' + esc(d.catatan) + '”</div>' : '<div class="mu sm">Tanpa catatan tambahan.</div>') +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0">' + badge('pri', d.prioritas) + '<span class="sm">' + ic('calendar') + ' Batas waktu: <b>' + (d.batas ? tgl(d.batas) : '-') + '</b></span></div><div class="xs mu" style="margin-bottom:6px">Tujuan yang ditandai:</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + (d.tujuanDitandai.map(j => '<span class="bd b-nu" style="border:1px solid var(--bd)">' + j + '</span>').join('') || '<span class="mu sm">Tidak ada penandaan.</span>') + '</div><div class="sm mu" style="margin-top:12px">' + ic('lock') + ' Keputusan dan catatan tidak dapat diubah oleh Admin</div></div>' +
      '<form class="card cp" id="fd"><h3>Tujuan Distribusi</h3><div class="mu sm" style="margin:2px 0 12px">Pilih unit kerja penerima lembar disposisi dan salinan surat (maks. 5).</div><fieldset style="border:0;padding:0;margin:0" ' + (ok ? '' : 'disabled') + '><div style="display:grid;gap:8px">' + JAB.map(j => { const on = d.tujuanDitandai.indexOf(j) >= 0; return '<label class="chk ' + (on ? 'on' : '') + '"><input type="checkbox" name="tuj" value="' + j + '" ' + (on ? 'checked' : '') + ' data-chg="kChk"> ' + j + '</label>'; }).join('') + '</div></fieldset>' +
      '<div class="note" style="margin-top:12px">' + ic('info') + '<div>Sesuai tanda Kepala Sekolah. Jika catatan menyebut tujuan lain, Anda dapat menyesuaikan; perubahan akan dicatat.</div></div>' +
      '<div class="note" style="margin-top:10px;background:#F8FAFC;color:var(--tx)">' + ic('file') + '<div><b>Lembar Disposisi (PDF)</b><br><span class="mu">Akan dibuat otomatis saat distribusi.</span></div></div>' +
      '<div class="mf"><a class="btn" href="#/distribusi">Batal</a><button class="btn pri" id="db" ' + (ok ? '' : 'disabled') + '>' + ic('send') + ' Distribusikan</button></div></form></div></div>',
    mount: () => $('#fd').addEventListener('submit', async e => {
      e.preventDefault(); const tuj = $$('input[name="tuj"]:checked').map(x => x.value), b = $('#db');
      if (!tuj.length) return toast('Pilih minimal satu tujuan distribusi.', 'e'); if (tuj.length > 5) return toast('Maksimal 5 penerima.', 'e');
      if (!await confirmBox('Distribusikan ke: ' + tuj.join(', ') + '?', 'Distribusikan')) return;
      try { b.disabled = true; b.textContent = 'Membuat Lembar Disposisi PDF…'; await tulis('dispDistribusi', { id, tujuan: tuj }); location.hash = '#/distribusi'; }
      catch (er) { toast(er.message, 'e'); b.disabled = false; b.innerHTML = ic('send') + ' Distribusikan'; }
    })
  };
}

// ======================= DISPOSISI MASUK (Penerima) =======================
V['disposisi-masuk'] = id => {
  if (id) return detailMasuk(id);
  const u = App.ui.dm, all = (App.S.disposisi || []).filter(d => d.status === 'Terdistribusi');
  let ds = all.filter(d => !u.st || (u.st === 'aktif' ? !semuaSelesai(d) : u.st === 'telat' ? telat(d) : d.penerima[0].status === u.st)).sort((a, b) => a.distWaktu < b.distWaktu ? 1 : -1);
  const n = Math.max(1, Math.ceil(ds.length / PER)); if (u.page > n) u.page = n; const sl = ds.slice((u.page - 1) * PER, u.page * PER);
  const row = d => { const s = kuotaSurat(d.idSurat), p = d.penerima[0]; return { s, p, d }; };
  return {
    title: 'Disposisi Masuk', html: '<div class="ph"><div><h2>Disposisi Masuk</h2><p>Disposisi yang didistribusikan kepada Anda.</p></div><select class="in" style="width:auto" data-chg="dmFilt"><option value="">Semua status</option>' + [['Belum Dibaca', 'Belum Dibaca'], ['Dibaca', 'Dibaca'], ['Selesai', 'Selesai'], ['aktif', 'Belum selesai'], ['telat', 'Melewati batas']].map(x => '<option value="' + x[0] + '" ' + (u.st === x[0] ? 'selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>' +
      '<div class="card">' + (ds.length ? '<div class="tw desk"><table><thead><tr><th>Surat</th><th>Keputusan</th><th>Prioritas</th><th>Batas Waktu</th><th>Status</th><th></th></tr></thead><tbody>' + sl.map(d => { const { s, p } = row(d); return '<tr><td><a class="b" href="#/disposisi-masuk/' + d.id + '" style="' + (p.status === 'Belum Dibaca' ? '' : 'font-weight:500') + '">' + esc(s.judul) + '</a><div class="xs mu">' + esc(s.asal || '') + '</div></td><td>' + badge('kep', d.keputusan) + '</td><td>' + badge('pri', d.prioritas) + '</td><td class="sm">' + (d.batas ? tgl(d.batas) : '-') + (telat(d) ? ' <span class="bd b-dg">Terlambat</span>' : '') + '</td><td>' + badge('tl', p.status) + '</td><td class="act"><a class="btn sm pri" href="#/disposisi-masuk/' + d.id + '">Buka</a></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="cards">' + sl.map(d => { const { s, p } = row(d); return '<div class="mc"><div style="display:flex;gap:6px;flex-wrap:wrap">' + badge('tl', p.status) + badge('pri', d.prioritas) + badge('kep', d.keputusan) + '</div><a class="tt" href="#/disposisi-masuk/' + d.id + '" style="font-weight:600;font-size:16px">' + esc(s.judul) + '</a><div class="mu sm">Batas: ' + (d.batas ? tgl(d.batas) : '-') + '</div><div class="bt"><a class="btn pri" href="#/disposisi-masuk/' + d.id + '">Buka ' + ic('chevr') + '</a></div></div>'; }).join('') + '</div>' + pagin(ds.length, u.page, 'mPage') : '<div class="empty">Belum ada disposisi untuk Anda.</div>') + '</div>'
  };
};
A.dmFilt = el => { App.ui.dm.st = el.value; App.ui.dm.page = 1; App.draw(); };
A.mPage = el => { App.ui.dm.page = +el.dataset.p; App.draw(); };

function detailMasuk(id) {
  const d = dispById(id); if (!d) return { title: 'Disposisi', html: '<div class="empty">Disposisi tidak ditemukan. <a href="#/disposisi-masuk">Kembali</a></div>' };
  const s = kuotaSurat(d.idSurat), p = d.penerima[0];
  return {
    title: 'Detail Disposisi', html: '<div class="crumb"><a href="#/disposisi-masuk">Disposisi Masuk</a> › Detail</div><div class="ph"><div><h2>' + esc(s.judul) + '</h2><p>' + esc([s.nomor && 'No. ' + s.nomor, s.asal].filter(Boolean).join(' • ')) + '</p></div><div id="dmst">' + badge('tl', p.status) + '</div></div>' +
      '<div class="split"><div class="card cp"><div class="pv"><iframe src="' + prevUrl(s.fid) + '" title="Pratinjau surat"></iframe></div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><a class="btn" target="_blank" rel="noopener" href="' + dlUrl(s.fid) + '">' + ic('download') + ' Download Surat</a><button class="btn" data-act="unduhLembar" data-id="' + d.id + '" ' + (d.lembar ? '' : 'disabled') + '>' + ic('file') + ' Download Lembar Disposisi</button><a class="btn" target="_blank" rel="noopener" href="' + viewUrl(s.fid) + '">' + ic('external') + ' Tab Baru</a></div></div>' +
      '<div style="display:grid;gap:16px"><div class="card cp"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><h3>Keputusan Kepala Sekolah</h3>' + badge('kep', d.keputusan) + '</div>' + (d.catatan ? '<div class="q">“' + esc(d.catatan) + '”</div>' : '') + '<dl class="kv" style="margin-top:12px"><dt>Prioritas</dt><dd>' + badge('pri', d.prioritas) + '</dd><dt>Batas waktu</dt><dd>' + (d.batas ? tgl(d.batas) : '-') + (telat(d) ? ' <span class="bd b-dg">Terlambat</span>' : '') + '</dd><dt>Tujuan Anda</dt><dd>' + esc(p.jabatan) + '</dd><dt>Diterima</dt><dd>' + tglJam(d.distWaktu) + '</dd></dl></div>' +
      '<form class="card cp" id="ft"><h3>Tindak Lanjut</h3>' + (p.status === 'Selesai' ? '<div class="note" style="background:var(--ok-bg);color:var(--ok);margin-top:10px">' + ic('check') + '<div>Selesai pada ' + tglJam(p.waktuSelesai) + (p.catatan ? '<br><b>Catatan:</b> ' + esc(p.catatan) : '') + '</div></div>' : '<div class="fld" style="margin-top:10px"><label>Catatan tindak lanjut</label><textarea class="in" name="cat" rows="4" placeholder="Tuliskan hasil tindak lanjut…"></textarea></div><div class="mf"><button class="btn pri" id="sb">' + ic('check') + ' Tandai Selesai</button></div>') + '</form></div></div>',
    mount: () => {
      if (p.status === 'Belum Dibaca') {
        p.status = 'Dibaca'; App.navCounts(); const e = $('#dmst'); if (e) e.innerHTML = badge('tl', 'Dibaca');
        Api.call('dispUbahStatus', { id, status: 'Dibaca' }).then(r => { if (r.boot) { r.boot.changed = true; App.ingest(r.boot); } }).catch(er => toast(er.message, 'e'));
      }
      if (s.id) tandaiBaca(s.id, 'Sudah Dibaca');
      const f = $('#ft'); if (f && p.status !== 'Selesai') f.addEventListener('submit', async e => {
        e.preventDefault(); const b = $('#sb'); if (!await confirmBox('Tandai disposisi ini selesai?', 'Tandai Selesai')) return;
        try { b.disabled = true; await tulis('dispUbahStatus', { id, status: 'Selesai', catatan: f.cat.value }); location.hash = '#/disposisi-masuk'; } catch (er) { toast(er.message, 'e'); b.disabled = false; }
      });
    }
  };
}
A.unduhLembar = async el => {
  const b = el; const t = b.innerHTML; b.disabled = true; b.textContent = 'Menyiapkan…';
  try { const r = await Api.call('dispPdf', { id: el.dataset.id }); simpanBlob(b64Blob(r.b64, 'application/pdf'), r.nama); toast('Lembar Disposisi diunduh.', 'o'); }
  catch (e) { toast(e.message, 'e'); } finally { b.disabled = false; b.innerHTML = t; }
};

// ======================= RIWAYAT =======================
function filtRiwayat() {
  const u = App.ui.riw, q = u.q.toLowerCase();
  return (App.S.disposisi || []).filter(d => {
    const s = kuotaSurat(d.idSurat); if (q && (s.judul + ' ' + s.nomor).toLowerCase().indexOf(q) < 0) return false;
    if (u.pri && d.prioritas !== u.pri) return false;
    if (u.st) { const st = statusDisp(d); if (u.st === 'aktif' ? st !== 'Aktif' && st !== 'Terlambat' : u.st === 'telat' ? st !== 'Terlambat' : st !== u.st) return false; }
    return true;
  }).sort((a, b) => a.tgl < b.tgl ? 1 : -1);
}
V.riwayat = id => {
  if (id) return detailRiwayat(id);
  const u = App.ui.riw;
  return {
    title: 'Riwayat Disposisi', html: '<div class="ph"><div><h2>Riwayat Disposisi</h2><p>Alur lengkap keputusan, distribusi, dan tindak lanjut penerima.</p></div></div><div class="card"><div class="fl"><div class="sr">' + ic('search') + '<input class="in" id="rq" placeholder="Cari perihal / nomor surat…" value="' + esc(u.q) + '" data-inp="rFilt"></div><select class="in" id="rs" data-chg="rFilt"><option value="">Semua status</option>' + [['Menunggu Distribusi', 'Menunggu Distribusi'], ['Terdistribusi', 'Terdistribusi'], ['aktif', 'Aktif'], ['Selesai', 'Selesai'], ['telat', 'Melewati batas']].map(x => '<option value="' + x[0] + '" ' + (u.st === x[0] ? 'selected' : '') + '>' + x[1] + '</option>').join('') + '</select><select class="in" id="rp" data-chg="rFilt"><option value="">Semua prioritas</option>' + PRIORITAS.map(x => '<option ' + (u.pri === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></div><div id="rl">' + listRiwayat() + '</div></div>'
  };
};
const PRIORITAS = ['Biasa', 'Segera', 'Sangat Segera'];
function listRiwayat() {
  const u = App.ui.riw, ds = filtRiwayat(), n = Math.max(1, Math.ceil(ds.length / PER)); if (u.page > n) u.page = n; const sl = ds.slice((u.page - 1) * PER, u.page * PER);
  if (!ds.length) return '<div class="empty">Tidak ada data.</div>';
  return '<div class="tw"><table><thead><tr><th>Surat</th><th>Keputusan</th><th>Prioritas</th><th>Batas</th><th>Status</th><th>Progres</th><th></th></tr></thead><tbody>' + sl.map(d => { const s = kuotaSurat(d.idSurat); return '<tr><td><a class="b" href="#/riwayat/' + d.id + '">' + esc(s.judul) + '</a><div class="xs mu">' + d.id + '</div></td><td>' + badge('kep', d.keputusan) + '</td><td>' + badge('pri', d.prioritas) + '</td><td class="sm">' + (d.batas ? tgl(d.batas) : '-') + '</td><td>' + badgeSD(d) + '</td><td class="sm">' + progres(d) + '</td><td class="act"><a class="lnk" href="#/riwayat/' + d.id + '">Detail</a></td></tr>'; }).join('') + '</tbody></table></div>' + pagin(ds.length, u.page, 'rPage');
}
A.rFilt = debounce(() => { const u = App.ui.riw; u.q = $('#rq').value; u.st = $('#rs').value; u.pri = $('#rp').value; u.page = 1; $('#rl').innerHTML = listRiwayat(); }, 200);
A.rPage = el => { App.ui.riw.page = +el.dataset.p; $('#rl').innerHTML = listRiwayat(); };

function detailRiwayat(id) {
  const d = dispById(id); if (!d) return { title: 'Riwayat', html: '<div class="empty">Tidak ditemukan. <a href="#/riwayat">Kembali</a></div>' };
  const s = kuotaSurat(d.idSurat), adm = App.role() === 'A', logs = adm ? (App.S.logWA || []).filter(l => l.idDisp === id) : [];
  const tl = (d.riwayat || []).map(r => '<li><div><b>' + esc(r.a) + '</b><div class="xs mu">' + esc(r.o) + ' • ' + tglJam(r.t) + '</div></div></li>').join('');
  return {
    title: 'Detail Riwayat', html: '<div class="crumb"><a href="#/riwayat">Riwayat Disposisi</a> › ' + d.id + '</div><div class="ph"><div><h2>' + esc(s.judul) + '</h2><p>' + esc([s.nomor && 'No. ' + s.nomor, s.asal].filter(Boolean).join(' • ')) + '</p></div><div style="display:flex;gap:8px;align-items:center">' + badgeSD(d) + '<button class="btn" data-act="buka" data-id="' + s.id + '">' + ic('eye') + ' Lihat Surat</button><button class="btn" data-act="unduhLembar" data-id="' + d.id + '" ' + (d.lembar ? '' : 'disabled') + '>' + ic('file') + ' Lembar Disposisi</button></div></div>' +
      '<div class="grid g12"><div style="display:grid;gap:16px"><div class="card cp"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><h3>Keputusan Kepala Sekolah</h3>' + badge('kep', d.keputusan) + '</div>' + (d.catatan ? '<div class="q">“' + esc(d.catatan) + '”</div>' : '') + '<dl class="kv" style="margin-top:12px"><dt>Prioritas</dt><dd>' + badge('pri', d.prioritas) + '</dd><dt>Batas waktu</dt><dd>' + (d.batas ? tgl(d.batas) : '-') + '</dd><dt>Tujuan ditandai</dt><dd>' + esc(d.tujuanDitandai.join(', ') || '-') + '</dd>' + (d.penyesuaian ? '<dt>Penyesuaian Admin</dt><dd>' + esc(d.penyesuaian) + '</dd>' : '') + '<dt>Didistribusikan</dt><dd>' + (d.distWaktu && d.status === 'Terdistribusi' ? esc(d.distOleh) + ' • ' + tglJam(d.distWaktu) : 'Belum') + '</dd></dl></div>' +
      '<div class="card"><div class="cp"><h3>Status Penerima</h3></div><div class="tw"><table><thead><tr><th>Jabatan</th><th>Penerima</th><th>WA</th><th>Status</th><th>Dibaca</th><th>Selesai</th></tr></thead><tbody>' + (d.penerima.map(p => '<tr><td>' + esc(p.jabatan) + '</td><td>' + esc(p.nama) + '</td><td>' + badge('wa', p.statusWA) + '</td><td>' + badge('tl', p.status) + (d.batas && d.batas < hariIni() && p.status !== 'Selesai' ? ' <span class="bd b-dg">Terlambat</span>' : '') + (p.catatan ? '<div class="xs mu">' + esc(p.catatan) + '</div>' : '') + '</td><td class="sm">' + (p.waktuDibaca ? tglJam(p.waktuDibaca) : '-') + '</td><td class="sm">' + (p.waktuSelesai ? tglJam(p.waktuSelesai) : '-') + '</td></tr>').join('') || '<tr><td colspan="6" class="empty">Belum didistribusikan.</td></tr>') + '</tbody></table></div></div>' +
      (adm ? '<div class="card"><div class="cp"><h3>Log WhatsApp</h3></div><div class="tw"><table><thead><tr><th>Waktu</th><th>Nomor</th><th>Jenis</th><th>Status</th><th></th></tr></thead><tbody>' + (logs.map(l => '<tr><td class="sm">' + tglJam(l.waktu) + '</td><td class="mono sm">' + esc(l.nomor) + '</td><td class="sm">' + esc(l.jenis) + '</td><td>' + badge('wa', l.status) + (l.status === 'Gagal' ? '<div class="xs mu">' + esc(l.resp) + '</div>' : '') + '</td><td class="act">' + (l.status === 'Gagal' ? '<button class="btn sm" data-act="waUlang" data-id="' + l.id + '">Kirim ulang</button>' : '') + '</td></tr>').join('') || '<tr><td colspan="5" class="empty">Belum ada pesan WA.</td></tr>') + '</tbody></table></div></div>' : '') + '</div>' +
      '<div class="card cp" style="align-self:start"><h3>Alur Disposisi</h3><ul class="tl" style="margin-top:14px">' + (tl || '<li><div class="mu">Belum ada riwayat.</div></li>') + '</ul></div></div>'
  };
}
A.waUlang = async el => { el.disabled = true; try { await tulis('waKirimUlang', { id: el.dataset.id }); } catch (e) { toast(e.message, 'e'); el.disabled = false; } };

// ======================= LAPORAN =======================
function dataLaporan() {
  const u = App.ui.lap, q = u.q.toLowerCase();
  return (App.S.disposisi || []).filter(d => {
    const s = kuotaSurat(d.idSurat), t = String(d.tgl).slice(0, 10);
    if (u.from && t < u.from) return false; if (u.to && t > u.to) return false;
    if (u.pri && d.prioritas !== u.pri) return false; if (u.jab && !d.penerima.some(p => p.jabatan === u.jab)) return false;
    if (u.st) { const st = statusDisp(d); if (u.st === 'aktif' ? st !== 'Aktif' && st !== 'Terlambat' : u.st === 'telat' ? st !== 'Terlambat' : st !== u.st) return false; }
    if (q && (s.judul + ' ' + s.nomor + ' ' + s.asal).toLowerCase().indexOf(q) < 0) return false; return true;
  }).sort((a, b) => a.tgl < b.tgl ? 1 : -1);
}
const barisLap = ds => ds.map((d, i) => { const s = kuotaSurat(d.idSurat); return [i + 1, tgl(d.tgl), s.nomor || '', s.judul, s.asal || '', d.keputusan, d.prioritas, d.batas ? tgl(d.batas) : '-', statusDisp(d), d.penerima.map(p => p.jabatan).join(', ') || d.tujuanDitandai.join(', '), progres(d)]; });
const HLAP = ['No', 'Tgl Keputusan', 'No. Surat', 'Perihal', 'Asal', 'Keputusan', 'Prioritas', 'Batas Waktu', 'Status', 'Tujuan', 'Progres'];
V.laporan = () => {
  const u = App.ui.lap;
  return {
    title: 'Laporan', html: '<div class="ph"><div><h2>Laporan Surat & Disposisi</h2><p>Filter data lalu unduh sebagai Excel atau PDF.</p></div><div style="display:flex;gap:8px"><button class="btn" data-act="expXlsx">' + ic('download') + ' Excel</button><button class="btn pri" data-act="expPdf">' + ic('download') + ' PDF</button></div></div>' +
      '<div class="card"><div class="fl"><div class="sr">' + ic('search') + '<input class="in" id="lq" placeholder="Cari…" value="' + esc(u.q) + '" data-inp="lFilt"></div><input class="in" type="date" id="lf" value="' + u.from + '" data-chg="lFilt" title="Dari"><input class="in" type="date" id="lt" value="' + u.to + '" data-chg="lFilt" title="Sampai"><select class="in" id="ls" data-chg="lFilt"><option value="">Semua status</option>' + [['Menunggu Distribusi', 'Menunggu Distribusi'], ['aktif', 'Aktif'], ['Selesai', 'Selesai'], ['telat', 'Melewati batas']].map(x => '<option value="' + x[0] + '" ' + (u.st === x[0] ? 'selected' : '') + '>' + x[1] + '</option>').join('') + '</select><select class="in" id="lp" data-chg="lFilt"><option value="">Semua prioritas</option>' + PRIORITAS.map(x => '<option ' + (u.pri === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select><select class="in" id="lj" data-chg="lFilt"><option value="">Semua jabatan</option>' + JAB.map(x => '<option ' + (u.jab === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></div><div id="ll">' + listLap() + '</div></div>'
  };
};
function listLap() {
  const ds = dataLaporan(), st = { all: ds.length, sel: ds.filter(d => statusDisp(d) === 'Selesai').length, tel: ds.filter(d => statusDisp(d) === 'Terlambat').length, mn: ds.filter(d => d.status === 'Menunggu Distribusi').length };
  return '<div style="padding:0 16px 12px;display:flex;gap:8px;flex-wrap:wrap"><span class="bd b-in">Total ' + st.all + '</span><span class="bd b-ok">Selesai ' + st.sel + '</span><span class="bd b-wn">Menunggu ' + st.mn + '</span><span class="bd b-dg">Terlambat ' + st.tel + '</span></div><div class="tw"><table><thead><tr>' + HLAP.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + (barisLap(ds).slice(0, 100).map(r => '<tr>' + r.map(c => '<td class="sm">' + esc(c) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="11" class="empty">Tidak ada data.</td></tr>') + '</tbody></table></div>' + (ds.length > 100 ? '<div class="pg"><span class="mu sm">Menampilkan 100 dari ' + ds.length + ' baris — ekspor memuat semuanya.</span></div>' : '');
}
A.lFilt = debounce(() => { Object.assign(App.ui.lap, { q: $('#lq').value, from: $('#lf').value, to: $('#lt').value, st: $('#ls').value, pri: $('#lp').value, jab: $('#lj').value }); $('#ll').innerHTML = listLap(); }, 200);
A.expXlsx = async el => {
  try { toast('Menyiapkan Excel…'); await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HLAP].concat(barisLap(dataLaporan()))), 'Disposisi');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['No', 'Tanggal Masuk', 'No. Surat', 'Judul', 'Asal', 'Status Disposisi']].concat((App.S.surat || []).map((s, i) => [i + 1, tgl(s.tgl), s.nomor, s.judul, s.asal, s.sd]))), 'Surat');
    XLSX.writeFile(wb, 'Laporan-Surat-Disposisi-' + hariIni() + '.xlsx'); } catch (e) { toast(e.message, 'e'); }
};
A.expPdf = async () => {
  try { toast('Menyiapkan PDF…'); await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' }); doc.setFontSize(14); doc.text('Laporan Surat Masuk & Disposisi — ' + ((App.S.settings || {}).NAMA_SEKOLAH || ''), 40, 36); doc.setFontSize(9); doc.text('Dicetak ' + tgl(hariIni()), 40, 50);
    doc.autoTable({ head: [HLAP], body: barisLap(dataLaporan()), startY: 62, styles: { fontSize: 7.5, cellPadding: 3 }, headStyles: { fillColor: [29, 78, 216] }, columnStyles: { 3: { cellWidth: 150 } } }); doc.save('Laporan-Surat-Disposisi-' + hariIni() + '.pdf'); } catch (e) { toast(e.message, 'e'); }
};

// ======================= PENGGUNA & WHATSAPP (Admin) =======================
V.pengguna = () => {
  const u = App.ui.usr, S = App.S;
  const tabs = '<div class="tabs">' + [['pengguna', 'Pengguna'], ['wa', 'WhatsApp & Notifikasi'], ['log', 'Log WA']].map(t => '<button class="' + (u.tab === t[0] ? 'on' : '') + '" data-act="uTab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
  let body = '';
  if (u.tab === 'pengguna') body = '<div class="card"><div class="tw"><table><thead><tr><th>Nama</th><th>Jabatan</th><th>Peran</th><th>WhatsApp</th><th>Status</th><th></th></tr></thead><tbody>' + (S.pengguna || []).map(p => '<tr><td><b>' + esc(p.nama) + '</b><div class="xs mu">' + esc(p.email) + '</div></td><td>' + esc(p.jabatan) + '</td><td>' + badge('sb', p.role, p.role).replace('b-nu', 'b-in') + '</td><td class="mono sm">' + esc(p.wa || '-') + ' ' + badge('wa', p.statusWA) + '</td><td>' + (p.aktif ? '<span class="bd b-ok">Aktif</span>' : '<span class="bd b-nu">Nonaktif</span>') + '</td><td class="act"><button class="lnk" data-act="uForm" data-e="' + esc(p.email) + '">Edit</button></td></tr>').join('') + '</tbody></table></div></div>';
  else if (u.tab === 'wa') {
    const st = S.settings || {}, r = S.rahasia || {};
    body = '<div class="grid g2e"><div class="card cp"><h3>Fonnte (WhatsApp)</h3><div class="mu sm" style="margin:2px 0 12px">Token disimpan aman di Script Properties — tidak pernah ditampilkan penuh.</div><div class="fld"><label>Token Fonnte ' + (r.fonnteAda ? '<span class="bd b-ok">Tersimpan: ' + esc(r.fonnte) + '</span>' : '<span class="bd b-dg">Belum diatur</span>') + '</label><input class="in" type="password" id="rt" placeholder="' + (r.fonnteAda ? 'Kosongkan = tidak berubah' : 'Tempel token Fonnte') + '" autocomplete="off"></div><div class="fld"><label>Google Client ID ' + (r.clientIdAda ? '<span class="bd b-ok">Tersimpan</span>' : '<span class="bd b-dg">Belum diatur</span>') + '</label><input class="in" id="rc" placeholder="' + (r.clientIdAda ? 'Kosongkan = tidak berubah' : 'xxxx.apps.googleusercontent.com') + '" autocomplete="off"></div><button class="btn pri" data-act="rSimpan">Simpan rahasia</button>' +
      '<hr style="border:0;border-top:1px solid var(--bd);margin:18px 0"><div class="fld"><label>Tes kirim WA ke nomor</label><input class="in" id="wt" placeholder="62812…"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="waTes">' + ic('chat') + ' Kirim Tes WA</button><button class="btn" data-act="waDet">' + ic('check') + ' Deteksi Nomor WA</button></div></div>' +
      '<div class="card cp"><h3>Pengaturan Aplikasi</h3><div class="fld" style="margin-top:12px"><label>Nama sekolah/instansi</label><input class="in" id="sn" value="' + esc(st.NAMA_SEKOLAH) + '"></div><div class="fld"><label>URL aplikasi (GitHub Pages)</label><input class="in" id="sl2" value="' + esc(st.LINK_APP) + '" placeholder="https://username.github.io/surat-masuk"><small>Dipakai pada tautan di pesan WhatsApp.</small></div><div class="row2"><div class="fld"><label>Notifikasi WhatsApp</label><select class="in" id="sw"><option ' + (st.NOTIF_WA_AKTIF === 'YA' ? 'selected' : '') + '>YA</option><option ' + (st.NOTIF_WA_AKTIF === 'TIDAK' ? 'selected' : '') + '>TIDAK</option></select></div><div class="fld"><label>Jeda antar pesan (detik)</label><input class="in" id="sj" type="number" min="0" max="30" value="' + esc(st.JEDA_WA_DETIK) + '"></div></div><button class="btn pri" data-act="sSimpan">Simpan pengaturan</button></div></div>';
  } else body = '<div class="card"><div class="tw"><table><thead><tr><th>Waktu</th><th>Nomor</th><th>Jenis</th><th>Disposisi</th><th>Status</th><th></th></tr></thead><tbody>' + ((S.logWA || []).map(l => '<tr><td class="sm">' + tglJam(l.waktu) + '</td><td class="mono sm">' + esc(l.nomor) + '</td><td class="sm">' + esc(l.jenis) + '</td><td class="sm">' + esc(l.idDisp) + '</td><td>' + badge('wa', l.status) + (l.status === 'Gagal' ? '<div class="xs mu">' + esc(l.resp) + '</div>' : '') + '</td><td class="act">' + (l.status === 'Gagal' ? '<button class="btn sm" data-act="waUlang" data-id="' + l.id + '">Kirim ulang</button>' : '') + '</td></tr>').join('') || '<tr><td colspan="6" class="empty">Belum ada log.</td></tr>') + '</tbody></table></div></div>';
  return { title: 'Pengguna', html: '<div class="ph"><div><h2>Pengguna & Notifikasi</h2><p>Kelola akun, peran, nomor WhatsApp, dan pengaturan pengiriman.</p></div>' + (u.tab === 'pengguna' ? '<button class="btn pri" data-act="uForm">' + ic('plus') + ' Tambah Pengguna</button>' : '') + '</div>' + tabs + body };
};
A.uTab = el => { App.ui.usr.tab = el.dataset.t; App.draw(); };
A.uForm = el => {
  const p = el && el.dataset.e ? (App.S.pengguna || []).filter(x => x.email === el.dataset.e)[0] : null;
  const m = openModal('<h3>' + (p ? 'Edit Pengguna' : 'Tambah Pengguna') + '</h3><form id="fu"><div class="fld"><label>Email Google *</label><input class="in" name="email" type="email" required ' + (p ? 'readonly' : '') + ' value="' + esc(p ? p.email : '') + '"></div><div class="fld"><label>Nama *</label><input class="in" name="nama" required value="' + esc(p ? p.nama : '') + '"></div><div class="row2"><div class="fld"><label>Peran *</label><select class="in" name="role">' + ['Admin', 'Pimpinan', 'Penerima'].map(r => '<option ' + (p && p.role === r ? 'selected' : '') + '>' + r + '</option>').join('') + '</select></div><div class="fld"><label>Jabatan *</label><input class="in" name="jabatan" list="jl" value="' + esc(p ? p.jabatan : '') + '"><datalist id="jl">' + JAB.concat(['Kepala Sekolah', 'Admin/Staf TU']).map(j => '<option>' + j + '</option>').join('') + '</datalist></div></div><div class="fld"><label>Nomor WhatsApp</label><input class="in" name="wa" placeholder="62812xxxxxxx" value="' + esc(p ? p.wa : '') + '"></div><label class="chk"><input type="checkbox" name="aktif" ' + (!p || p.aktif ? 'checked' : '') + '> Akun aktif</label><div class="note" style="margin-top:12px">' + ic('info') + '<div>Peran <b>Penerima</b> harus berjabatan salah satu dari 5 tujuan disposisi.</div></div><div class="mf"><button type="button" class="btn" data-x>Batal</button><button class="btn pri">Simpan</button></div></form>');
  m.addEventListener('click', e => { if (e.target.closest('[data-x]')) m.remove(); });
  $('#fu', m).addEventListener('submit', async e => { e.preventDefault(); const f = e.target; try { await tulis('userSave', { email: f.email.value, nama: f.nama.value, role: f.role.value, jabatan: f.jabatan.value, wa: f.wa.value, aktif: f.aktif.checked }); m.remove(); } catch (er) { toast(er.message, 'e'); } });
};
A.rSimpan = async () => { try { const r = await tulis('rahasiaSimpan', { FONNTE_TOKEN: $('#rt').value, GOOGLE_CLIENT_ID: $('#rc').value }); if (r.rahasia) App.S.rahasia = r.rahasia; App.draw(); } catch (e) { toast(e.message, 'e'); } };
A.sSimpan = async () => { try { await tulis('settingSave', { NAMA_SEKOLAH: $('#sn').value, LINK_APP: $('#sl2').value, NOTIF_WA_AKTIF: $('#sw').value, JEDA_WA_DETIK: $('#sj').value }); } catch (e) { toast(e.message, 'e'); } };
A.waTes = async el => { el.disabled = true; try { await tulis('waTest', { nomor: $('#wt').value }, false).then(r => toast(r.message, 'o')); } catch (e) { toast(e.message, 'e'); } el.disabled = false; };
A.waDet = async el => { el.disabled = true; try { await tulis('waDeteksi', {}); } catch (e) { toast(e.message, 'e'); } el.disabled = false; };
