// ============================================
// APP SHELL — state, router, login, UI helper
// ============================================
const TAHAP_AKTIF = 4;

const MENU = [
  { id: 'dashboard',  label: 'Dashboard',          icon: '🏠', tahap: 1, sub: 'Ringkasan progres penyusunan buku' },
  { id: 'mapel',      label: 'Mata Pelajaran',     icon: '📘', tahap: 1, sub: 'Daftar mapel dan penekanan khususnya' },
  { id: 'cptp',       label: 'CP & TP',            icon: '🎯', tahap: 1, sub: 'Capaian dan Tujuan Pembelajaran per fase dan kelas' },
  { id: 'kerangka',   label: 'Kerangka Baku',      icon: '🧩', tahap: 1, sub: 'Pola bab dan bagian buku yang dipakai semua mapel' },
  { group: 'Penyusunan Buku' },
  { id: 'buku',       label: 'Daftar Buku',        icon: '📚', tahap: 2, sub: 'Semua buku dan pembuatan buku baru' },
  { id: 'editor',     label: 'Editor Buku',        icon: '✍️', tahap: 3, sub: 'Outline, isi bab, soal, dan bagian buku' },
  { id: 'pratinjau',  label: 'Pratinjau Buku',     icon: '📖', tahap: 4, sub: 'Lihat bentuk buku, balik halaman, simpan PDF' },
  { id: 'aset',       label: 'Gambar & Prompt',    icon: '🖼️', tahap: 4, sub: 'Prompt gambar otomatis untuk ChatGPT/Gemini, lalu unggah hasilnya' },
  { id: 'cetak',      label: 'Cetak & Ekspor',     icon: '🖨️', tahap: 4, sub: 'PDF, Word, dan kirim email' },
  { id: 'referensi',  label: 'Referensi Pola',     icon: '📎', tahap: 5, sub: 'Contoh outline/buku untuk ditiru AI' },
  { id: 'brainstorm', label: 'Brainstorming',      icon: '✨', tahap: 5, sub: 'Ide materi sesuai usia dan TP' },
  { id: 'sampul',     label: 'Sampul Kustom',      icon: '🎨', tahap: 5, sub: 'Desain sampul bergambar' },
  { group: 'Sistem' },
  { id: 'pengaturan', label: 'Pengaturan',         icon: '⚙️', tahap: 1, sub: 'Sekolah, ukuran buku, AI Gemini, dan PIN' }
];

const State = {
  boot: null,        // data bootstrap dari server
  route: 'dashboard',
  cpMapel: null,     // mapel terpilih di halaman CP & TP
  cpFase: 'A'
};

const Pages = {};    // diisi di pages.js

// ---------------- HELPER UMUM ----------------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

function esc(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function hashParam(k) { return new URLSearchParams(location.hash.split('?')[1] || '').get(k); }
function go(route, params) { const q = params ? '?' + new URLSearchParams(params).toString() : ''; location.hash = '#/' + route + q; }
function isTrue(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function kelasFase(f) { return { A: [1, 2], B: [3, 4], C: [5, 6] }[f] || []; }
function faseKelas(k) { k = Number(k); return k <= 2 ? 'A' : k <= 4 ? 'B' : 'C'; }
function mapelAktif() { return (State.boot?.mapel || []).filter(m => isTrue(m.aktif)); }
function cariMapel(id) { return (State.boot?.mapel || []).find(m => m.id_mapel === id); }

function showLoading(show, text = 'Memuat...') {
  $('#loading-text').textContent = text;
  $('#loading').classList.toggle('hidden', !show);
}

function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast glass toast-${type}`;
  el.innerHTML = `<span>${type === 'error' ? '⚠️' : type === 'info' ? 'ℹ️' : '✅'}</span><p>${esc(msg)}</p>`;
  $('#toast-root').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, type === 'error' ? 6000 : 3500);
}

/**
 * Buka modal. buttons: [{label, cls, onClick(modal) -> boolean|Promise (true = tutup)}]
 */
function openModal({ title, body, buttons = [], wide = false, onOpen }) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `
    <div class="modal glass ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-x aria-label="Tutup">✕</button></div>
      <div class="modal-body">${body}</div>
      <div class="modal-foot"></div>
    </div>`;
  const modal = {
    el: wrap,
    close() { wrap.classList.remove('show'); setTimeout(() => wrap.remove(), 200); document.removeEventListener('keydown', onKey); }
  };
  const onKey = e => { if (e.key === 'Escape') modal.close(); };
  const foot = $('.modal-foot', wrap);
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (b.cls || 'btn-ghost');
    btn.textContent = b.label;
    btn.onclick = async () => {
      if (!b.onClick) return modal.close();
      btn.disabled = true;
      try { const r = await b.onClick(modal); if (r !== false) modal.close(); }
      catch (err) { toast(err.message, 'error'); }
      finally { btn.disabled = false; }
    };
    foot.appendChild(btn);
  });
  $('[data-x]', wrap).onclick = () => modal.close();
  wrap.addEventListener('mousedown', e => { if (e.target === wrap) modal.close(); });
  document.addEventListener('keydown', onKey);
  $('#modal-root').appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('show'));
  if (onOpen) onOpen(modal);
  return modal;
}

function confirmDialog(message, okLabel = 'Ya, lanjutkan', danger = true) {
  return new Promise(resolve => {
    let done = false;
    const m = openModal({
      title: 'Konfirmasi',
      body: `<p>${esc(message)}</p>`,
      buttons: [
        { label: 'Batal', cls: 'btn-ghost', onClick: () => { done = true; resolve(false); } },
        { label: okLabel, cls: danger ? 'btn-danger' : 'btn-gold', onClick: () => { done = true; resolve(true); } }
      ]
    });
    const close = m.close;
    m.close = () => { if (!done) resolve(false); close(); };
  });
}

/** Ambil nilai form: input[name] → objek. Checkbox → true/false */
function formData(root) {
  const o = {};
  $$('[name]', root).forEach(el => {
    o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  });
  return o;
}

// ---------------- APP ----------------
const App = {
  async mulai() {
    $('#login-form').addEventListener('submit', e => { e.preventDefault(); this.masuk(); });
    $('#btn-logout').onclick = () => this.keluar();
    $('#btn-menu').onclick = () => this.toggleSidebar(true);
    $('#sidebar-backdrop').onclick = () => this.toggleSidebar(false);
    window.addEventListener('hashchange', () => this.render());

    if (API.token()) {
      try { await this.muatBoot(true); this.tampilApp(); return; }
      catch (err) { /* token kedaluwarsa → ke login */ }
    }
    this.tampilLogin();
  },

  tampilLogin(msg = '') {
    $('#app-view').classList.add('hidden');
    $('#login-view').classList.remove('hidden');
    $('#login-msg').textContent = msg;
    setTimeout(() => $('#pin-input').focus(), 50);
  },

  async masuk() {
    const pin = $('#pin-input').value.trim();
    const btn = $('#login-form button');
    btn.disabled = true; btn.textContent = 'Memeriksa...';
    $('#login-msg').textContent = '';
    try {
      const r = await API.call('login', { pin });
      API.setToken(r.token);
      $('#pin-input').value = '';
      await this.muatBoot(true);
      this.tampilApp();
      toast(r.message);
    } catch (err) {
      $('#login-msg').textContent = err.message;
    } finally {
      btn.disabled = false; btn.textContent = 'Masuk';
    }
  },

  async keluar(paksa = false) {
    if (!paksa) { try { await API.call('logout'); } catch (e) { } }
    API.setToken('');
    State.boot = null;
    this.tampilLogin(paksa ? 'Sesi berakhir. Silakan masuk lagi.' : '');
  },

  async muatBoot(diam = false) {
    const r = await API.call('getBootstrap', {}, diam ? {} : { loading: 'Memuat data...' });
    State.boot = r.data;
    this.updateBadge();
    return r.data;
  },

  tampilApp() {
    $('#login-view').classList.add('hidden');
    $('#app-view').classList.remove('hidden');
    if (!location.hash) location.hash = '#/dashboard';
    this.render();
  },

  updateBadge() {
    const b = $('#gemini-badge');
    const siap = State.boot?.geminiSiap;
    b.className = 'badge ' + (siap ? 'badge-ok' : 'badge-warn');
    b.textContent = siap ? '🤖 Gemini siap' : '🤖 Gemini belum diatur';
    b.onclick = () => { location.hash = '#/pengaturan'; };
  },

  toggleSidebar(open) {
    $('#sidebar').classList.toggle('open', open);
    $('#sidebar-backdrop').classList.toggle('hidden', !open);
  },

  renderNav() {
    $('#nav').innerHTML = MENU.map(m => {
      if (m.group) return `<div class="nav-group">${esc(m.group)}</div>`;
      const kunci = m.tahap > TAHAP_AKTIF;
      return `<a href="#/${m.id}" class="nav-item ${State.route === m.id ? 'active' : ''} ${kunci ? 'locked' : ''}">
        <span class="nav-ic">${m.icon}</span><span>${esc(m.label)}</span>
        ${kunci ? `<span class="nav-tag">Segera</span>` : ''}
      </a>`;
    }).join('');
  },

  async render() {
    if (!State.boot) return;
    const id = (location.hash.replace('#/', '') || 'dashboard').split('?')[0];
    const menu = MENU.find(m => m.id === id) || MENU[0];
    State.route = menu.id;
    this.renderNav();
    this.toggleSidebar(false);
    $('#modal-root').innerHTML = '';
    $('#page-title').textContent = menu.label;
    $('#page-sub').textContent = menu.sub || '';
    const page = $('#page');
    page.classList.remove('fade-in'); void page.offsetWidth; page.classList.add('fade-in');

    if (menu.tahap > TAHAP_AKTIF) return Pages.segera(page, menu);
    try { await (Pages[menu.id] || Pages.segera)(page, menu); }
    catch (err) { page.innerHTML = `<div class="glass card empty"><p>⚠️ ${esc(err.message)}</p></div>`; }
  }
};

document.addEventListener('DOMContentLoaded', () => App.mulai());
