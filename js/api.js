/* api.js — fetch ke GAS: POST text/plain (tanpa preflight), dedupe baca, epoch tulis, pengukur */
const READ_ACT = /^(sync|bootstrap|authConfig)$/;
const Api = {
  token: localStorage.getItem('smd_tok') || '', _in: {}, _ep: 0, perf: [], onAuth: null, _dt: null,
  setToken(t) { this.token = t || ''; t ? localStorage.setItem('smd_tok', t) : localStorage.removeItem('smd_tok'); },
  async _run(action, data) {
    const t0 = performance.now(); let j;
    try {
      const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: this.token, data: data || {} }) });
      j = await r.json();
    } catch (e) { const er = new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.'); er.net = true; throw er; }
    this.perf.push({ aksi: action, total: Math.round(performance.now() - t0), server: j.ms, cache: !!j.cached }); if (this.perf.length > 60) this.perf.shift();
    if (j.code === 'AUTH') { if (this.onAuth) this.onAuth(); throw new Error(j.message); }
    if (j.nq) this.scheduleDrain();
    if (j.success === false && !j.duplicate) throw new Error(j.message || 'Permintaan gagal.');
    return j;
  },
  async call(action, data) {
    if (!READ_ACT.test(action)) { this._ep++; return this._run(action, data); }
    const k = this._ep + '|' + action + '|' + JSON.stringify(data || {});
    if (this._in[k]) return this._in[k];
    const p = this._run(action, data); this._in[k] = p;
    const f = () => { delete this._in[k]; }; p.then(f, f);
    return p;
  },
  /** Antrean WA dikirim di luar jalur respons: debounce 400 ms, ulang maks. 3× bila masih ada sisa. */
  scheduleDrain(n) {
    clearTimeout(this._dt);
    this._dt = setTimeout(async () => {
      try { const r = await this._run('drain', {}); if (r.left > 0 && (n || 0) < 3) this.scheduleDrain((n || 0) + 1); else if (r.sent !== undefined && App.refreshSoon) App.refreshSoon(); } catch (e) {}
    }, 400);
  }
};
const Perf = { table() { console.table(Api.perf); }, summary() { const g = {}; Api.perf.forEach(p => { (g[p.aksi] = g[p.aksi] || []).push(p.total); }); const o = {}; Object.keys(g).forEach(k => { o[k] = Math.round(g[k].reduce((a, b) => a + b, 0) / g[k].length) + ' ms (n=' + g[k].length + ')'; }); console.table(o); } };
