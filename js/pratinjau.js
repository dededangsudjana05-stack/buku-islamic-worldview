// ============================================
// PRATINJAU BUKU (flipbook) + GAMBAR & PROMPT
// ============================================

// ---------- Helper teks → HTML halaman buku ----------
const RE_GAMBAR_FE = /\[Gambar:\s*([^\]|]*?)\s*(?:\|\s*id=([\w-]+)\s*)?\]/gi;
function parseGambarFE(teks) {
  const out = [];
  String(teks || '').replace(RE_GAMBAR_FE, (m, d, id) => { out.push({ deskripsi: String(d || '').trim(), fileId: id || '' }); return m; });
  return out;
}
const urlDrive = (id) => id ? `https://drive.google.com/thumbnail?id=${id}&sz=w1200` : '';
const tebal = (s) => esc(String(s == null ? '' : s).replace(/`+/g, ''))
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/\[( |x|v|✓|√)?\]/gi, (m, a) => `<span class="bk-box in">${a && a.trim() ? '✓' : ''}</span>`)
  .replace(/□/g, '<span class="kg-kotak in"></span>');

// =====================================================================
// LEMBAR KEGIATAN — penanda yang digambar otomatis oleh aplikasi
//   [benda: 🍎×3 + 🍎×2 = ?]     benda untuk dihitung (boleh + − = vs ?)
//   [tebalkan: 1 2 3 4 5]        angka putus-putus untuk ditebalkan
//   [deret: 3 5 1 5 8 5]         deretan angka untuk dilingkari
//   [jodohkan: 🍎×3=3; 🍌×5=5]   kiri benda, kanan angka diacak, tarik garis
//   [warnai: bintang×6]          bentuk kosong untuk diwarnai (bintang, lingkaran, kotak, segitiga, hati, persegi panjang)
//   [garis-bilangan: 0-10 | kosong 3,7]
//   [turus: 🍎 Apel, 🍌 Pisang]  tabel turus
//   [kotak: 3 + 2 = □]           kalimat matematika dengan kotak jawaban
// =====================================================================
const RE_KEG = /\[(benda|tebalkan|deret|jodohkan|warnai|garis[- ]bilangan|turus|kotak)\s*:\s*([^\]]*)\]/gi;
const acakStabil = (arr, kunci) => { let h = 0; for (const ch of String(kunci)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const grupBenda = (tok) => {
  const m = String(tok).trim().match(/^(.+?)\s*[×xX*]\s*(\d{1,2})$/);
  if (!m) return null;
  const n = Math.min(20, Number(m[2])), e = esc(m[1].trim());
  let isi = '';
  for (let i = 0; i < n; i++) isi += `<span>${e}</span>`;
  return `<span class="kg-grup" style="--k:${Math.max(1, Math.min(5, n))}">${isi}</span>`;
};
const BENTUK = {
  bintang: '<polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38"/>',
  lingkaran: '<circle cx="50" cy="50" r="42"/>', bulat: '<circle cx="50" cy="50" r="42"/>',
  kotak: '<rect x="10" y="10" width="80" height="80" rx="4"/>', persegi: '<rect x="10" y="10" width="80" height="80" rx="4"/>',
  segitiga: '<polygon points="50,8 94,90 6,90"/>',
  hati: '<path d="M50 88 C10 60 4 34 22 20 C36 9 48 18 50 28 C52 18 64 9 78 20 C96 34 90 60 50 88Z"/>',
  'persegi panjang': '<rect x="4" y="25" width="92" height="50" rx="4"/>'
};
function kegiatanHtml(jenis, spec) {
  jenis = jenis.toLowerCase().replace(' ', '-');
  spec = String(spec || '').trim();
  if (jenis === 'benda' || jenis === 'kotak') {
    const toks = spec.split(/\s*(\+|−|–|-|=|\bvs\b|,|\?|□|\.\.\.)\s*/i).filter(t => t && t.trim());
    const isi = toks.map(t => {
      const g = grupBenda(t);
      if (g) return g;
      if (/^(\?|□|\.\.\.)$/.test(t)) return '<span class="kg-kotak"></span>';
      if (/^(\+|−|–|-|=)$/.test(t)) return `<span class="kg-op">${t === '-' || t === '–' ? '−' : esc(t)}</span>`;
      if (/^vs$/i.test(t)) return '<span class="kg-op kecil">dan</span>';
      if (t === ',') return '<span class="kg-jeda"></span>';
      return `<span class="kg-angka">${esc(t)}</span>`;
    }).join('');
    return `<div class="kg kg-benda">${isi}</div>`;
  }
  if (jenis === 'tebalkan') {
    const toks = [];
    spec.split(/[\s,]+/).filter(Boolean).forEach(t => { const m = t.match(/^(.+?)[×x](\d+)$/); if (m) for (let i = 0; i < Math.min(12, +m[2]); i++) toks.push(m[1]); else toks.push(t); });
    return `<div class="kg kg-tebal">${toks.slice(0, 14).map(t => `<svg viewBox="0 0 ${36 * Math.max(1, t.length)} 60"><text x="50%" y="50" text-anchor="middle">${esc(t)}</text></svg>`).join('')}</div>`;
  }
  if (jenis === 'deret') return `<div class="kg kg-deret">${spec.split(/[\s,]+/).filter(Boolean).slice(0, 16).map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
  if (jenis === 'jodohkan') {
    const pas = spec.split(/\s*;\s*/).map(x => x.split('=')).filter(x => x.length === 2).slice(0, 6);
    const kanan = acakStabil(pas.map(x => x[1].trim()), spec);
    const baris = pas.map((x, i) => `<div class="kg-jd-baris"><div class="kg-jd-kiri">${grupBenda(x[0]) || esc(x[0])}<i></i></div><div class="kg-jd-kanan"><i></i><span class="kg-angka">${esc(kanan[i])}</span></div></div>`);
    return `<div class="kg kg-jodoh">${baris.join('')}</div>`;
  }
  if (jenis === 'warnai') {
    return `<div class="kg kg-warna">${spec.split(/\s*,\s*/).map(t => {
      const m = t.match(/^(.+?)\s*[×x]\s*(\d+)$/); const nama = (m ? m[1] : t).trim().toLowerCase(); const n = m ? Math.min(12, +m[2]) : 1;
      const g = BENTUK[nama] || BENTUK.lingkaran;
      return Array.from({ length: n }, () => `<svg viewBox="0 0 100 100">${g}</svg>`).join('');
    }).join('<span class="kg-jeda"></span>')}</div>`;
  }
  if (jenis === 'garis-bilangan') {
    const [rentang, opsi = ''] = spec.split('|');
    const m = rentang.match(/(\d+)\s*[-–]\s*(\d+)/) || [0, 0, 10];
    const a = +m[1], b = Math.min(+m[2], a + 20);
    const kosong = ((opsi.match(/kosong\s*([\d,\s]+)/i) || [])[1] || '').split(/[\s,]+/).filter(Boolean).map(Number);
    const n = b - a, W = 1000, pad = 30, step = (W - 2 * pad) / Math.max(1, n);
    let g = `<line x1="${pad - 15}" y1="40" x2="${W - pad + 15}" y2="40"/>`;
    for (let i = 0; i <= n; i++) {
      const x = pad + i * step, v = a + i;
      g += `<line x1="${x}" y1="30" x2="${x}" y2="50"/>`;
      g += kosong.includes(v) ? `<rect x="${x - 17}" y="58" width="34" height="34" rx="6" class="kosong"/>` : `<text x="${x}" y="86" text-anchor="middle">${v}</text>`;
    }
    return `<div class="kg kg-gb"><svg viewBox="0 0 ${W} 100" preserveAspectRatio="xMidYMid meet">${g}</svg></div>`;
  }
  if (jenis === 'turus') {
    const rows = spec.split(/\s*,\s*/).filter(Boolean).slice(0, 4);
    return `<div class="kg kg-turus"><table><tr><th>Benda</th><th>Turus</th><th>Banyak</th></tr>${rows.map(r => `<tr><td>${esc(r)}</td><td></td><td></td></tr>`).join('')}</table></div>`;
  }
  return '';
}
/** Teks satu baris → [teks tanpa penanda, daftar html kegiatan] */
function pisahKegiatan(l) {
  const keg = [];
  const sisa = String(l).replace(RE_KEG, (m, j, sp) => { keg.push(kegiatanHtml(j, sp)); return ''; });
  return [sisa, keg];
}
/** Teks soal: kalimat + gambar kegiatan */
const soalHtml = (t) => { const [sisa, keg] = pisahKegiatan(t); return `<p>${tebal(sisa.trim())}</p>${keg.join('')}`; };

const WARNA_CERIA = ['#f06292', '#42a5f5', '#66bb6a', '#ab47bc', '#ffa726', '#26c6da'];
const WARNA_JUDUL = ['#ec407a', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#00acc1'];

/** Nomor berbentuk bunga warna-warni */
function bunga(n, c) {
  const kelopak = [0, 45, 90, 135, 180, 225, 270, 315].map(a => {
    const r = a * Math.PI / 180;
    return `<circle cx="${(20 + 11 * Math.cos(r)).toFixed(1)}" cy="${(20 + 11 * Math.sin(r)).toFixed(1)}" r="8"/>`;
  }).join('');
  return `<span class="flw" style="--c:${c}"><svg viewBox="0 0 40 40" aria-hidden="true">${kelopak}<circle cx="20" cy="20" r="12.5"/></svg><b>${esc(n)}</b></span>`;
}
/** Judul berhuruf pelangi (per kata tidak terpotong) */
function pelangi(t) {
  let i = 0;
  return String(t).split(/\s+/).map(w => `<span class="w">${[...w].map(ch => `<span style="color:${WARNA_JUDUL[i++ % WARNA_JUDUL.length]}">${esc(ch)}</span>`).join('')}</span>`).join(' ');
}
const maskotImg = (url, sisi) => url ? `<img class="msk msk-${sisi}" src="${esc(url)}" alt="">` : '';

/** Ubah teks rubrik menjadi blok HTML. Blok pertama/terakhir diberi tepi kotak */
function teksKeBlok(teks, tone = '', namaRubrik = '') {
  const item = [];
  const antreGambar = [];
  const label = String(namaRubrik).toLowerCase().replace(/[^a-z]/g, '');
  let pertama = true;
  String(teks || '').replace(/\r/g, '').split('\n').forEach(raw => {
    const l = raw.replace(/\s+$/, '');
    if (!l.trim()) return;
    // buang baris pertama yang hanya mengulang nama rubrik / label "Nilai ..."
    if (pertama) {
      pertama = false;
      const bersih = l.toLowerCase().replace(/\*|:/g, '').trim();
      const huruf = bersih.replace(/[^a-z]/g, '');
      if ((label && huruf === label) || /^nilai (qur'?ani|tauhid|adab|hikmah)$/.test(bersih)) return;
    }
    // penanda gambar boleh di mana saja (di dalam poin, nomor, atau kalimat)
    const gbr = parseGambarFE(l);
    if (gbr.length) {
      const sisa = l.replace(RE_GAMBAR_FE, '').replace(/^\s*([-•]|\d+[.)])\s*$/, '').trim();
      if (sisa && !/^([-•]|\d+[.)])$/.test(sisa)) { keluarkanGambar(); pushBaris(sisa); }
      antreGambar.push(...gbr);
      return;
    }
    keluarkanGambar();
    const [sisaK, keg] = pisahKegiatan(l);
    if (keg.length) {
      const teksK = sisaK.replace(/^\s*([-•]|\d+[.)])\s*$/, '').trim();
      if (teksK && teksK.replace(/^\s*([-•]|\d+[.)])\s*/, '').trim()) pushBaris(sisaK.replace(/\s+$/, ''));
      keg.forEach(h => item.push(c => h.replace('class="kg ', `class="kg${c} `)));
      return;
    }
    pushBaris(l);
  });
  keluarkanGambar();
  // gambar berurutan (2–3) ditampilkan berdampingan
  function keluarkanGambar() {
    while (antreGambar.length) {
      const grup = antreGambar.splice(0, 3);
      const satu = (g, kecil) => g.fileId
        ? `<div class="bk-fig${kecil ? ' kecil' : ''}"><img src="${urlDrive(g.fileId)}" alt="${esc(g.deskripsi)}"></div>`
        : `<div class="bk-fig ph${kecil ? ' kecil' : ''}"><span>🖼️</span><small>${esc(g.deskripsi)}</small></div>`;
      item.push(c => `<div class="bk-img${grup.length > 1 ? ' baris' : ''}${c}">${grup.map(g => satu(g, grup.length > 1)).join('')}</div>`);
    }
  }
  function pushBaris(l) {
    l = String(l).replace(/`+/g, '');
    // "kalimat. [ ] Aku sudah bisa ..." → dua baris
    const mPisah = l.match(/^(.*?[.!?:])\s+(\[( |x|v|✓|√)?\]\s+.+)$/i);
    if (mPisah && mPisah[1].trim()) { pushBaris(mPisah[1]); pushBaris(mPisah[2]); return; }
    // subjudul / kalimat pengantar (diakhiri titik dua) selalu ikut baris sesudahnya
    const tt = l.trim(), polos = tt.replace(/\*\*/g, '');
    const subjudul = polos.length <= 90 && (/^\*\*[^*]+\*\*:?$/.test(tt) || /:$/.test(polos) ||
      /^[A-H][.)]\s+\S/.test(polos) && polos.length <= 60 || /^(ayo|mari)\s+[a-z]+( [a-z]+)?[!.]?$/i.test(polos));
    const kw = subjudul ? ' kwn' : '';
    const mC = l.match(/^\s*\[( |x|v|✓|√)?\]\s+(.*)$/i);
    if (mC) { item.push(c => `<div class="bk-li cek${c}"><span class="bk-box">${mC[1] && mC[1].trim() ? '✓' : ''}</span><span>${tebal(mC[2])}</span></div>`); return; }
    const mB = l.match(/^(\s*)[-•]\s+(.*)$/), mN = l.match(/^(\s*)(\d+)[.)]\s+(.*)$/);
    const arab = (l.match(/[\u0600-\u06FF]/g) || []).length > l.length * 0.4;
    if (mB) item.push(c => `<div class="bk-li${kw}${mB[1].length >= 2 ? ' sub' : ''}${c}"><span class="bk-dot b"></span><span>${tebal(mB[2])}</span></div>`);
    else if (mN) item.push(c => `<div class="bk-li num${kw}${c}"><span class="bk-dot">${mN[2]}.</span><span>${tebal(mN[3])}</span></div>`);
    else if (arab) item.push(c => `<p class="bk-arab kwn${c}" dir="rtl">${esc(l.trim())}</p>`);
    else item.push(c => `<p class="bk-p${subjudul ? ' bk-sub' : ''}${kw}${c}">${tebal(l.trim())}</p>`);
  }
  return item.map((f, i) => {
    if (!tone) return f('');
    let c = ` in-box tone-${tone}`;
    if (i === 0) c += ' bx-top';
    if (i === item.length - 1) c += ' bx-bot';
    return f(c);
  });
}

/** Warna kotak tiap rubrik berdasar namanya */
function toneRubrik(nama) {
  const n = String(nama).toLowerCase();
  if (n.includes('ayat') || n.includes('hadits')) return 'qurani';
  if (n.includes('tauhid')) return 'gold';
  if (n.includes('adab')) return 'pink';
  if (n.includes('hikmah')) return 'lav';
  if (n.includes('mengingat') || n.includes('refleksi')) return 'sky';
  if (n.includes('mencoba')) return 'mint';
  if (n.includes('kolaborasi') || n.includes('pengayaan')) return 'peach';
  if (n.includes('orang tua')) return 'grey';
  if (n.includes('pembuka')) return 'sky';
  return '';
}

// ---------- Mesin penyusun halaman otomatis ----------
function susunHalaman(D, opsi = {}) {
  const warna = D.mapel.warna_tema || '#2A9D8F';
  const M = D.maskot || {};
  const ukur = document.createElement('div');
  ukur.className = 'bk-measure';
  ukur.style.cssText = `--pw:${D.lebar}cm;--ph:${D.tinggi}cm;--fs:${D.fs}pt;--warna:${warna}`;
  document.body.appendChild(ukur);

  const pages = [];
  const anchor = {};
  let cur = null;

  const mulai = (cls = '') => {
    const pg = document.createElement('div');
    pg.className = 'pg ' + cls;
    pg.innerHTML = `<div class="pg-body"></div><div class="pg-foot"><span>.</span>${bunga('00', warna)}</div>`;
    ukur.appendChild(pg);
    cur = { pg, body: pg.querySelector('.pg-body'), cls };
  };
  const lebih = () => cur.body.scrollHeight > cur.body.clientHeight + 1;
  const tutup = () => {
    if (cur && cur.body.children.length) pages.push({ html: cur.body.innerHTML, nomor: true, cls: cur.cls });
    if (cur) cur.pg.remove();
    cur = null;
  };
  const tambah = (html) => {
    if (!cur) mulai();
    const t = document.createElement('div'); t.innerHTML = html;
    const el = t.firstElementChild;
    cur.body.appendChild(el);
    if (!lebih()) return;
    cur.body.removeChild(el);
    const bawa = [];
    while (cur.body.lastElementChild && cur.body.lastElementChild.classList.contains('kwn')) bawa.unshift(cur.body.removeChild(cur.body.lastElementChild));
    if (!cur.body.children.length) { bawa.forEach(b => cur.body.appendChild(b)); cur.body.appendChild(el); tutup(); return; }
    // tepi bawah kotak pada halaman lama, tepi atas pada halaman baru → kotak tetap terlihat rapi
    const akhirLama = cur.body.lastElementChild;
    if (akhirLama && akhirLama.classList.contains('in-box')) akhirLama.classList.add('bx-bot');
    tutup(); mulai();
    bawa.forEach(b => cur.body.appendChild(b));
    cur.body.appendChild(el);
    rapikanAtas();
    if (lebih()) tutup();
  };
  // kotak yang bersambung: beri tepi atas di halaman baru
  const rapikanAtas = () => {
    const a = cur && cur.body.firstElementChild;
    if (a && a.classList.contains('in-box') && !a.classList.contains('bx-top')) a.classList.add('bx-top', 'bx-cont');
  };
  const jadiEl = (h) => { const t = document.createElement('div'); t.innerHTML = h; return t.firstElementChild; };
  /** Tambah beberapa blok sebagai satu kesatuan: kalau tidak muat, pindah utuh ke halaman berikutnya.
      Hanya kalau satu halaman penuh pun tidak cukup, blok dipecah biasa. */
  // seberapa penuh halaman saat ini (0–1)
  const terisi = () => {
    if (!cur || !cur.body.lastElementChild) return 0;
    const b = cur.body.getBoundingClientRect();
    return (cur.body.lastElementChild.getBoundingClientRect().bottom - b.top) / (cur.body.clientHeight || 1);
  };
  // apakah blok-blok ini muat dalam satu halaman kosong?
  const muatSehalaman = (list) => {
    const simpan = cur; mulai(); const uji = cur;
    list.map(jadiEl).forEach(e => uji.body.appendChild(e));
    const muat = !lebih(); uji.pg.remove(); cur = simpan;
    return muat;
  };
  // halaman yang baru terisi sedikit diberi ruang coret-coret/menggambar agar tidak kosong melompong
  const isiSisa = () => {
    if (!cur || !cur.body.lastElementChild) return;
    const t = terisi();
    if (t > 0 && t < 0.62) cur.body.insertAdjacentHTML('beforeend', `<div class="ruang-catat"><span>✏️ Ruang Coret-coret &amp; Menggambar</span></div>`);
  };
  const tambahGrup = (list, cobaSaja = false) => {
    if (list.length <= 1) { list.forEach(tambah); return true; }
    if (!cur) mulai();
    const els = list.map(jadiEl);
    els.forEach(e => cur.body.appendChild(e));
    if (!lebih()) return true;
    els.forEach(e => e.remove());
    // terlalu besar untuk satu halaman → pecah biasa mulai dari halaman ini
    if (!cur.body.children.length || !muatSehalaman(list)) { if (cobaSaja) return false; list.forEach(tambah); return true; }
    // pindah utuh ke halaman berikutnya (judul/subjudul terakhir ikut pindah)
    const bawa = [];
    while (cur.body.lastElementChild && cur.body.lastElementChild.classList.contains('kwn')) bawa.unshift(cur.body.removeChild(cur.body.lastElementChild));
    if (cur.body.children.length) {
      const akhir = cur.body.lastElementChild;
      if (akhir.classList.contains('in-box')) akhir.classList.add('bx-bot');
      tutup(); mulai();
    }
    bawa.forEach(e => cur.body.appendChild(e));
    const baru = list.map(jadiEl);
    baru.forEach(e => cur.body.appendChild(e));
    rapikanAtas();
    if (lebih()) { baru.forEach(e => e.remove()); list.forEach(tambah); } // sangat jarang: pecah biasa
    return true;
  };
  const halamanBaru = (id, cls = '') => { tutup(); mulai(cls); if (id) anchor[id] = pages.length; };
  const halamanUtuh = (html, cls) => { tutup(); pages.push({ html, nomor: false, cls, utuh: true }); };
  const papan = (judul, sub = '', besar = false) => `
    <div class="papan-wrap kwn ${M.putra || M.putri ? 'ada-msk' : ''}">
      ${maskotImg(M.putra, 'kiri')}
      <div class="papan ${besar ? 'besar' : ''}">${sub ? `<span class="papan-sub">${esc(sub)}</span>` : ''}<h1>${esc(judul)}</h1></div>
      ${maskotImg(M.putri, 'kanan')}
    </div>`;

  // ===== SAMPUL DEPAN =====
  const fase = { 1: 'A', 2: 'A', 3: 'B', 4: 'B', 5: 'C', 6: 'C' }[Number(D.buku.kelas)] || '';
  const adaGambar = !!D.buku.url_sampul;
  halamanUtuh(`
    <div class="cover2 ${adaGambar ? 'bergambar' : ''}" style="--warna:${warna}">
      ${adaGambar ? `<img class="cv-bg" src="${esc(D.buku.url_sampul)}" alt="">` : `<div class="cv-sun"></div><div class="cv-clouds"></div><div class="cv-grass"></div>`}
      <div class="cv-school">${esc(D.sekolah)}</div>
      <div class="cv-board">
        <span class="cv-mapel">${esc(D.mapel.nama_mapel)}</span>
        <h1 class="cv-title">${pelangi(D.buku.judul)}</h1>
        ${D.buku.subjudul ? `<div class="cv-sub">${esc(D.buku.subjudul)}</div>` : ''}
      </div>
      <div class="cv-kelas">Kelas ${esc(D.buku.kelas)}</div>
      ${!adaGambar ? `<div class="cv-tokoh">${M.putra ? `<img src="${esc(M.putra)}">` : ''}${M.putri ? `<img src="${esc(M.putri)}">` : ''}${!M.putra && !M.putri ? '<span>📚</span>' : ''}</div>` : '<div class="cv-spacer"></div>'}
      ${opsi.guru ? `<div class="cv-guru">📘 EDISI GURU</div>` : `<div class="cv-nama"><div><span>Nama</span><b>:</b><i></i></div><div><span>Kelas</span><b>:</b><i></i></div></div>`}
      <div class="cv-quote">⭐ Belajar dengan Bismillah, tumbuh dengan akhlak mulia ❤</div>
      <div class="cv-fase">Fase ${fase} · Tahun Ajaran ${esc(D.buku.tahun_ajaran || '')}</div>
    </div>`, 'pg-cover');

  // ===== HALAMAN IDENTITAS (balik sampul) =====
  const I = D.identitas || {};
  const timRow = (k, v) => String(v || '').trim() ? `<div class="idt-row"><span>${esc(k)}</span><b>${esc(String(v).replace(/\n/g, ', '))}</b></div>` : '';
  halamanUtuh(`
    <div class="idt-page">
      <div class="idt-top">
        <div class="idt-judul">${esc(D.buku.judul)}</div>
        <div class="idt-sub">${esc(D.mapel.nama_mapel)} untuk Kelas ${esc(D.buku.kelas)} SD · Fase ${fase}${opsi.guru ? ' · Buku Guru' : ' · Buku Siswa'}</div>
      </div>
      <div class="idt-tim">
        ${timRow('Penulis', I.penulis)}${timRow('Editor', I.editor)}${timRow('Penelaah', I.penelaah)}${timRow('Ilustrator', I.ilustrator)}${timRow('Desain Sampul & Tata Letak', I.desain)}
        ${!I.penulis && !I.editor ? ['Penulis', 'Editor', 'Ilustrator'].map(k => `<div class="idt-row"><span>${k}</span><b class="idt-garis"></b></div>`).join('') : ''}
      </div>
      <div class="idt-bawah">
        <div class="idt-penerbit"><span>Diterbitkan oleh</span><b>${esc(I.penerbit || D.sekolah)}</b>${I.alamat ? `<small>${esc(I.alamat)}</small>` : ''}</div>
        <div class="idt-meta">${esc([I.kota, I.tahun].filter(Boolean).join(', '))}${I.cetakan ? ' · ' + esc(I.cetakan) : ''}${I.isbn ? `<br>ISBN: ${esc(I.isbn)}` : ''}</div>
        <p class="idt-hak">© ${esc(I.tahun || '')} ${esc(I.penerbit || D.sekolah)}. ${esc(I.hak_cipta || '')}</p>
      </div>
    </div>`, 'pg-idt');

  // ===== BAGIAN AWAL / AKHIR =====
  const tocItems = [];
  const judulBagian = (t, id) => { halamanBaru(id); tambah(`<h1 class="bk-h1 kwn">${esc(t)}</h1>`); };
  const renderBagian = (g) => {
    const n = g.nama_bagian.toLowerCase(), id = 'bg-' + g.id_bagian;
    if (n === 'sampul') return;
    if (n.includes('petunjuk')) {
      halamanBaru(id); tocItems.push({ t: 'Petunjuk Penggunaan Buku', id });
      tambah(papan('Petunjuk Penggunaan Buku'));
      tambah(`<div class="ws-ins kwn">Setiap bab memiliki bagian-bagian berikut. Perhatikan ikonnya, ya!</div>`);
      tambah(`<div class="pet-grid">${D.rubrik.map(r => `<div class="pet-row tone-${toneRubrik(r.nama_rubrik) || 'none'}"><span class="pet-ic">${esc(r.ikon)}</span><div><b>${esc(r.nama_rubrik)}</b><small>${esc(r.deskripsi)}</small></div></div>`).join('')}</div>`);
      return;
    }
    if (n.includes('daftar isi')) {
      halamanBaru(id);
      tambah(papan('Daftar Isi'));
      tambah(`<div class="toc-slot" data-toc="1"></div>`);
      return;
    }
    if (n.includes('cp') && n.includes('tp')) {
      halamanBaru(id); tocItems.push({ t: 'Capaian dan Tujuan Pembelajaran', id });
      tambah(papan('Capaian & Tujuan Pembelajaran'));
      if (D.cp.length) {
        tambah(`<div class="rb-head kwn tone-sky"><span class="rb-ico">🎯</span>Capaian Pembelajaran Fase ${fase}</div>`);
        D.cp.forEach((c, i, a) => tambah(`<div class="tbl-row in-box tone-sky${i === 0 ? ' bx-top' : ''}${i === a.length - 1 ? ' bx-bot' : ''}"><b>${esc(c.elemen)}</b><span>${esc(c.deskripsi_cp)}</span></div>`));
      }
      tambah(`<div class="rb-head kwn tone-mint"><span class="rb-ico">🧭</span>Tujuan Pembelajaran Kelas ${esc(D.buku.kelas)}</div>`);
      const babTp = {};
      D.bab.forEach(b => (b.id_tp_terkait || '').split(',').filter(Boolean).forEach(t => (babTp[t] = babTp[t] || []).push(b.no_bab)));
      D.tp.forEach((t, i, a) => tambah(`<div class="tbl-row tp in-box tone-mint${i === 0 ? ' bx-top' : ''}${i === a.length - 1 ? ' bx-bot' : ''}"><b>${esc(t.kode_tp)}</b><span>${esc(t.deskripsi_tp)}</span><em>Bab ${(babTp[t.id_tp] || ['-']).join(', ')}</em></div>`));
      return;
    }
    if (n.includes('profil') && !String(g.isi || '').trim() && (I.profil || []).length) {
      halamanBaru(id); tocItems.push({ t: 'Profil Tim Penyusun', id });
      tambah(papan('Profil Tim Penyusun'));
      I.profil.forEach((p, i) => tambah(`<div class="pr-card" style="--c:${WARNA_CERIA[i % WARNA_CERIA.length]}">
        <div class="pr-ava">${p.url_foto ? `<img src="${esc(p.url_foto)}">` : '<span>👤</span>'}</div>
        <div><span class="pr-peran">${esc(p.peran)}</span><h3>${esc(p.nama)}</h3>${p.bio ? `<p>${tebal(p.bio).replace(/\n/g, '<br>')}</p>` : ''}</div></div>`));
      return;
    }
    if (!String(g.isi || '').trim()) return;
    halamanBaru(id); tocItems.push({ t: g.nama_bagian, id });
    tambah(papan(g.nama_bagian));
    teksKeBlok(g.isi).map(h => /pustaka/i.test(n) ? h.replace('class="bk-p', 'class="bk-p pustaka') : h).forEach(tambah);
  };

  D.bagian.filter(g => g.posisi === 'awal').forEach(renderBagian);

  // ===== BAB =====
  const tpMap = Object.fromEntries(D.tp.map(t => [t.id_tp, t]));
  D.bab.forEach((b, bi) => {
    const id = 'bab-' + b.id_bab;
    halamanBaru(id, 'pg-bab');
    tocItems.push({ t: b.judul_bab, id, bab: b.no_bab, warna: WARNA_CERIA[bi % WARNA_CERIA.length] });
    const tps = (b.id_tp_terkait || '').split(',').filter(Boolean).map(t => tpMap[t]).filter(Boolean);
    tambah(papan(b.judul_bab, 'BAB ' + b.no_bab, true));
    tambah(`<div class="bab-info">${b.tujuan_bab ? `<p>🌟 ${esc(b.tujuan_bab)}</p>` : ''}
      ${tps.length ? `<div class="bab-tp">${tps.map(t => `<span title="${esc(t.deskripsi_tp)}">🎯 ${esc(t.kode_tp)}</span>`).join('')}</div>` : ''}</div>`);

    D.rubrik.forEach(r => {
      const isi = String(b.konten[r.id_rubrik] || '').trim();
      const uji = /uji/i.test(r.nama_rubrik);
      if (uji) {
        if (!isi && !b.soal.length) return;
        // ===== LEMBAR LATIHAN (halaman baru, gaya LKS) =====
        isiSisa();
        halamanBaru('', 'pg-ws');
        tambah(papan('Uji Kemampuan', `Bab ${b.no_bab} · ${b.judul_bab}`));
        tambah(`<div class="ws-nama kwn"><div><span>Nama</span>:<i></i></div><div><span>Kelas</span>:<i></i></div></div>`);
        const pertama = isi.split('\n').map(x => x.trim()).find(x => x && !/^(\[gambar:|[-•]\s|\d+[.)]\s)/i.test(x)) || '';
        const ins = pertama && pertama.length <= 160 && !/^uji kemampuan[!.:]*$/i.test(pertama.replace(/\*/g, '')) ? pertama : 'Jawablah pertanyaan berikut dengan benar!';
        tambah(`<div class="ws-ins kwn">✏️ ${tebal(ins)}</div>`);
        b.soal.forEach((s, i) => {
          const c = WARNA_CERIA[i % WARNA_CERIA.length];
          const jawab = s.tipe === 'PG'
            ? `<div class="sl-opsi">${(s.opsi || []).map((o, j) => `<span><b>${String.fromCharCode(97 + j)}.</b> ${esc(String(o).replace(/^[a-e][.)]\s*/i, ''))}</span>`).join('')}</div>`
            : `<div class="sl-jawab">${s.tipe === 'uraian' ? '<i></i><i></i>' : '<i></i>'}</div>`;
          const kunci = opsi.guru && (s.kunci || s.pembahasan) ? `<div class="sl-kunci">✔ Kunci: ${esc(s.kunci || '-')}${s.pembahasan ? ' — ' + esc(s.pembahasan) : ''}</div>` : '';
          tambah(`<div class="ws-soal" style="--c:${c}">${bunga((i + 1) + '.', c)}<div class="ws-q">${soalHtml(s.pertanyaan)}${jawab}${kunci}</div></div>`);
        });
        tambah(`<div class="ws-end">❤ Selamat Mengerjakan! ❤</div>`);
        return;
      }
      if (!isi) return;
      const tone = toneRubrik(r.nama_rubrik);
      const kepala = `<div class="rb-head kwn tone-${tone || 'none'}"><span class="rb-ico">${esc(r.ikon)}</span>${esc(r.nama_rubrik)}<span class="rb-star">⭐</span></div>`;
      const blok = teksKeBlok(isi, tone, r.nama_rubrik);
      // ayat/hadits: SELALU satu halaman (judul + bacaan Arab + arti + sumber)
      if (tone === 'qurani' || /ayat|hadits|dalil/i.test(r.nama_rubrik)) { tambahGrup([kepala, ...blok]); return; }
      // kotak pendek: pindah utuh hanya bila halaman sudah lebih dari setengah terisi
      if (blok.length <= 8 && terisi() >= 0.5 && tambahGrup([kepala, ...blok], true)) return;
      // dipecah rapi: judul ikut beberapa baris awal, baris terakhir tidak ditinggal sendirian
      let n = Math.min(2, blok.length);
      while (n < blok.length && /\bkwn\b/.test(blok[n - 1].slice(0, 120))) n++;
      const akhir = blok.length - n >= 4 ? blok.splice(-2) : [];
      tambahGrup([kepala, ...blok.splice(0, n)]);
      blok.forEach(tambah);
      if (akhir.length) tambahGrup(akhir);
    });
    isiSisa();
  });

  D.bagian.filter(g => g.posisi === 'akhir').forEach(renderBagian);
  tutup();

  // ===== SAMPUL BELAKANG (jumlah halaman genap) =====
  if ((pages.length + 1) % 2 === 1) pages.push({ html: `<div class="catatan-hal"><h2>📝 Catatanku</h2>${'<i></i>'.repeat(14)}</div>`, nomor: true, cls: 'pg-catatan' });
  pages.push({ html: `
    <div class="cover2 back" style="--warna:${warna}">
      <div class="cv-sun"></div><div class="cv-clouds"></div><div class="cv-grass"></div>
      <div class="cv-school">${esc(D.sekolah)}</div>
      <div class="cv-tokoh kecil">${M.putra ? `<img src="${esc(M.putra)}">` : ''}${M.putri ? `<img src="${esc(M.putri)}">` : ''}${!M.putra && !M.putri ? '<span>🌙</span>' : ''}</div>
      <div class="cv-blurb">Buku <b>${esc(D.buku.judul)}</b> disusun untuk murid kelas ${esc(D.buku.kelas)} dengan memadukan Kurikulum Merdeka dan nilai-nilai <b>Islamic Worldview</b>: Qur'ani, Tauhid, Adab, dan Hikmah.</div>
      <div class="cv-fase">${esc(D.mapel.nama_mapel)} · Kelas ${esc(D.buku.kelas)} · ${esc(D.buku.tahun_ajaran || '')}</div>
    </div>`, nomor: false, cls: 'pg-cover', utuh: true });

  // ===== Daftar isi dengan nomor halaman sebenarnya =====
  const tocHtml = tocItems.map(it => it.bab
    ? `<div class="toc-row bab" style="--c:${it.warna}">${bunga(it.bab, it.warna)}<span>${esc(it.t)}</span><i></i><b>${anchor[it.id] ?? ''}</b></div>`
    : `<div class="toc-row"><span>${esc(it.t)}</span><i></i><b>${anchor[it.id] ?? ''}</b></div>`).join('');
  pages.forEach(p => { p.html = p.html.replace(/<div class="toc-slot" data-toc="1"><\/div>/, `<div class="toc">${tocHtml}</div>`); });

  ukur.remove();
  return pages;
}

/** HTML satu halaman siap tampil */
function htmlHalaman(p, i, D) {
  if (p.utuh) return `<div class="pg ${p.cls}">${p.html}</div>`;
  return `<div class="pg ${p.cls || ''}"><div class="pg-body">${p.html}</div>
    ${p.nomor ? `<div class="pg-foot"><span>${esc(D.buku.judul)}</span>${bunga(i, D.mapel.warna_tema || '#2A9D8F')}</div>` : ''}</div>`;
}

// ============================================
// HALAMAN PRATINJAU
// ============================================
Pages.pratinjau = async (el) => {
  const id = hashParam('id');
  el.innerHTML = loadingCard();
  const list = (await API.call('listBuku')).data;
  if (!list.length) { el.innerHTML = `<div class="glass card empty"><div class="empty-ic">📖</div><h3>Belum ada buku</h3><a class="btn btn-gold" href="#/buku">＋ Buat buku</a></div>`; return; }
  const idAktif = id && list.find(b => b.id_buku === id) ? id : list[0].id_buku;
  if (!id) history.replaceState(null, '', `#/pratinjau?id=${idAktif}`);

  el.innerHTML = `
    <div class="glass card toolbar-card fb-toolbar">
      <label class="inline">Buku <select id="pv-buku">${list.map(b => `<option value="${esc(b.id_buku)}" ${b.id_buku === idAktif ? 'selected' : ''}>${esc(b.judul)} — Kelas ${esc(b.kelas)}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="pv-guru"> Buku Guru (tampilkan kunci)</label>
      <div class="toolbar-actions">
        <a class="btn btn-ghost btn-sm" href="#/editor?id=${esc(idAktif)}">✍️ Editor</a>
        <a class="btn btn-ghost btn-sm" href="#/aset?id=${esc(idAktif)}">🖼️ Gambar</a>
        <button class="btn btn-gold btn-sm" id="pv-pdf">🖨️ Simpan sebagai PDF</button>
      </div>
    </div>
    <div class="glass card fb-wrap" id="fb-wrap">${loadingCard('Menyusun halaman buku...')}</div>`;
  $('#pv-buku', el).onchange = e => go('pratinjau', { id: e.target.value });

  let D;
  try { D = (await API.call('getBukuLengkap', { id_buku: idAktif })).data; }
  catch (err) { $('#fb-wrap', el).innerHTML = `<p>⚠️ ${esc(err.message)}</p>`; return; }
  D.lebar = Number(String(D.buku.lebar_cm).replace(',', '.')) || 17.6;
  D.tinggi = Number(String(D.buku.tinggi_cm).replace(',', '.')) || 25;
  // kelas rendah: huruf minimal 14 pt (pembaca pemula), kelas 3–4 minimal 12 pt
  const minFs = Number(D.buku.kelas) <= 2 ? 14 : Number(D.buku.kelas) <= 4 ? 12 : 11;
  D.fs = Math.max(Number(D.buku.ukuran_font) || 13, minFs);
  try { await document.fonts.ready; } catch (e) { }

  let pages = [], flipped = 0, single = false, idx = 0;
  const wrap = $('#fb-wrap', el);

  const bangun = () => {
    pages = susunHalaman(D, { guru: $('#pv-guru', el).checked });
    single = wrap.clientWidth < 760;
    const css = `--pw:${D.lebar}cm;--ph:${D.tinggi}cm;--fs:${D.fs}pt;--warna:${D.mapel.warna_tema || '#2A9D8F'}`;
    if (single) {
      wrap.innerHTML = `<div class="fb-stage single" style="${css}"><div class="fb-scale"><div class="fb-single"></div></div></div>${kontrol()}`;
    } else {
      const L = pages.length / 2;
      let leaves = '';
      for (let i = 0; i < L; i++) {
        leaves += `<div class="leaf" data-i="${i}"><div class="face front">${htmlHalaman(pages[2 * i], 2 * i, D)}</div><div class="face back">${htmlHalaman(pages[2 * i + 1], 2 * i + 1, D)}</div></div>`;
      }
      wrap.innerHTML = `<div class="fb-stage" style="${css}"><div class="fb-scale"><div class="fb-book">${leaves}</div></div></div>${kontrol()}`;
    }
    pasangKontrol();
    skala();
    tampil(false);
  };

  const kontrol = () => `
    <div class="fb-ctrl">
      <button class="btn btn-ghost" id="fb-awal" title="Sampul">⏮</button>
      <button class="btn btn-ghost" id="fb-prev">◀ Sebelumnya</button>
      <span id="fb-info" class="chip"></span>
      <button class="btn btn-gold" id="fb-next">Berikutnya ▶</button>
      <button class="btn btn-ghost" id="fb-akhir" title="Sampul belakang">⏭</button>
    </div>
    <p class="muted small center">Klik sisi kanan buku untuk membalik ke depan, sisi kiri untuk kembali. Bisa juga pakai tombol ← → di keyboard. Total ${pages.length} halaman.</p>`;

  const skala = () => {
    const stage = $('.fb-stage', wrap), sc = $('.fb-scale', wrap);
    if (!stage) return;
    const tmp = document.createElement('div'); tmp.className = 'pg'; tmp.style.cssText = stage.getAttribute('style'); tmp.style.position = 'absolute'; tmp.style.visibility = 'hidden';
    document.body.appendChild(tmp); const pw = tmp.offsetWidth, ph = tmp.offsetHeight; tmp.remove();
    const bw = single ? pw : pw * 2;
    const maxW = stage.clientWidth - 20, maxH = Math.max(420, window.innerHeight - 300);
    const s = Math.min(1, maxW / bw, maxH / ph);
    sc.style.transform = `scale(${s})`;
    sc.style.width = bw + 'px'; sc.style.height = ph + 'px';
    stage.style.height = (ph * s + 20) + 'px';
  };

  const tampil = (anim = true) => {
    const info = $('#fb-info', wrap);
    if (single) {
      $('.fb-single', wrap).innerHTML = htmlHalaman(pages[idx], idx, D);
      info.textContent = idx === 0 ? 'Sampul' : (idx === pages.length - 1 ? 'Sampul belakang' : `Halaman ${idx} / ${pages.length - 1}`);
      return;
    }
    const leaves = $$('.leaf', wrap), L = leaves.length;
    leaves.forEach((lf, i) => {
      const f = i < flipped;
      if (lf.classList.contains('flipped') !== f && anim) {
        lf.style.zIndex = 500;
        setTimeout(() => { lf.style.zIndex = f ? i + 1 : L - i; }, 750);
      } else lf.style.zIndex = f ? i + 1 : L - i;
      lf.classList.toggle('flipped', f);
    });
    const book = $('.fb-book', wrap);
    book.classList.toggle('closed-front', flipped === 0);
    book.classList.toggle('closed-back', flipped === L);
    const kiri = 2 * flipped - 1, kanan = 2 * flipped;
    info.textContent = flipped === 0 ? 'Sampul' : (flipped === L ? 'Sampul belakang' : `Halaman ${kiri}–${kanan} / ${pages.length - 1}`);
  };

  const maju = () => { if (single) { if (idx < pages.length - 1) { idx++; tampil(); } return; } if (flipped < pages.length / 2) { flipped++; tampil(); } };
  const mundur = () => { if (single) { if (idx > 0) { idx--; tampil(); } return; } if (flipped > 0) { flipped--; tampil(); } };

  const pasangKontrol = () => {
    $('#fb-next', wrap).onclick = maju;
    $('#fb-prev', wrap).onclick = mundur;
    $('#fb-awal', wrap).onclick = () => { flipped = 0; idx = 0; tampil(); };
    $('#fb-akhir', wrap).onclick = () => { flipped = pages.length / 2; idx = pages.length - 1; tampil(); };
    $('.fb-stage', wrap).onclick = (e) => {
      if (e.target.closest('button,a')) return;
      const r = e.currentTarget.getBoundingClientRect();
      (e.clientX - r.left > r.width / 2) ? maju() : mundur();
    };
  };

  const onKey = (e) => {
    if (State.route !== 'pratinjau' || document.querySelector('.modal-wrap')) return;
    if (e.key === 'ArrowRight') maju();
    if (e.key === 'ArrowLeft') mundur();
  };
  document.removeEventListener('keydown', window.__fbKey || (() => { }));
  window.__fbKey = onKey;
  document.addEventListener('keydown', onKey);
  window.onresize = () => { if (State.route === 'pratinjau') skala(); };

  $('#pv-guru', el).onchange = () => { flipped = 0; idx = 0; bangun(); };
  $('#pv-pdf', el).onclick = () => cetakPdf(pages, D, $('#pv-guru', el).checked);
  bangun();
};

/** Cetak semua halaman lewat dialog print browser → "Simpan sebagai PDF" */
async function cetakPdf(pages, D, guru) {
  document.getElementById('print-root')?.remove();
  document.getElementById('print-style')?.remove();
  const root = document.createElement('div');
  root.id = 'print-root';
  root.style.cssText = `--pw:${D.lebar}cm;--ph:${D.tinggi}cm;--fs:${D.fs}pt;--warna:${D.mapel.warna_tema || '#2A9D8F'}`;
  root.innerHTML = pages.map((p, i) => htmlHalaman(p, i, D)).join('');
  document.body.appendChild(root);
  const st = document.createElement('style');
  st.id = 'print-style';
  st.textContent = `@page { size: ${D.lebar}cm ${D.tinggi}cm; margin: 0; }`;
  document.head.appendChild(st);
  // gambar isi cukup 800 px (±250 dpi di halaman B5) → PDF lebih ringan & cepat; sampul tetap tajam
  $$('img', root).forEach(img => {
    if (img.closest('.cover2, .pg-cover')) return;
    if (/drive\.google\.com\/thumbnail/.test(img.src)) img.src = img.src.replace(/sz=w\d+/, 'sz=w800');
  });
  showLoading(true, `Menyiapkan ${pages.length} halaman untuk PDF...`);
  await Promise.all($$('img', root).map(img => (img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; }))
    .then(() => img.decode ? img.decode().catch(() => { }) : 0)));
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  showLoading(false);
  document.body.classList.add('printing');
  const lama = document.title;
  document.title = D.buku.judul + (guru ? ' - Buku Guru' : ' - Buku Siswa');
  toast(`Di jendela cetak pilih "Simpan sebagai PDF". Pratinjau ${pages.length} halaman butuh ±1 menit — tunggu sampai muncul, jangan diklik ulang.`, 'info');
  setTimeout(() => {
    window.print();
    document.body.classList.remove('printing');
    document.title = lama;
    root.remove(); st.remove();
  }, 300);
}

// ============================================
// GAMBAR & PROMPT
// ============================================
// ---------- Variasi tokoh, pakaian & latar agar gambar tidak seragam ----------
const VARIASI_GAMBAR = {
  putra: [
    'baju koko biru muda lengan panjang, celana panjang krem, peci putih',
    'kaos lengan panjang hijau, celana panjang jeans, tanpa peci',
    'kemeja batik anak warna cokelat-oranye, celana panjang hitam, peci hitam',
    'baju olahraga sekolah lengan panjang biru-putih, sepatu kets',
    'gamis/jubah anak putih, peci rajut putih',
    'kemeja kotak-kotak merah lengan panjang, celana panjang abu-abu',
    'sweater kuning, celana panjang biru dongker',
    'seragam pramuka cokelat dengan celana panjang, peci hitam'
  ],
  putri: [
    'gamis merah muda dan jilbab ungu muda menutup dada',
    'tunik kuning, rok panjang biru, jilbab putih',
    'gamis hijau tosca dan jilbab krem',
    'baju olahraga lengan panjang dan celana panjang, jilbab instan olahraga biru',
    'baju batik lengan panjang, rok panjang cokelat, jilbab oranye',
    'sweater lavender, rok panjang abu-abu, jilbab putih',
    'seragam pramuka cokelat dengan rok panjang, jilbab cokelat',
    'gamis biru muda bermotif bunga kecil, jilbab biru dongker'
  ],
  pendamping: [
    'seorang ustadzah (guru perempuan) berjilbab lebar dan bergamis sopan yang sedang membimbing dengan ramah',
    'seorang ustadz (guru laki-laki) berpeci dan berkemeja batik yang sedang menjelaskan dengan ceria',
    'ayah berbaju koko dan berpeci yang tersenyum hangat',
    'ibu bergamis dan berjilbab lebar yang penuh kasih sayang',
    'teman-teman sekelas (laki-laki dan perempuan) dengan pakaian berbeda-beda yang sedang bekerja sama',
    'kakek berpeci dan nenek berjilbab yang sedang bercerita',
    'kakak laki-laki atau kakak perempuan yang membantu belajar',
    'penjual di pasar tradisional yang ramah (berpakaian sopan)'
  ],
  latar: [
    'ruang kelas yang cerah dengan papan tulis dan rak buku',
    'ruang keluarga di rumah yang hangat',
    'teras masjid yang bersih dan sejuk',
    'halaman sekolah dengan pohon rindang dan bunga',
    'pasar tradisional yang tertata dan bersih',
    'kebun sayur dan buah di belakang rumah',
    'dapur rumah yang rapi',
    'taman bermain dengan rumput hijau'
  ]
};
function acakTetap(teks, n, geser = 0) {
  let h = geser * 7919;
  for (const ch of String(teks)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2d + geser) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) % n;
}

function buatPrompt(it, ctx) {
  const d = it.deskripsi || '';
  const V = VARIASI_GAMBAR;
  const pa = V.putra[acakTetap(d, V.putra.length, 1)];
  const pi = V.putri[acakTetap(d, V.putri.length, 2)];
  const pd = V.pendamping[acakTetap(d, V.pendamping.length, 3)];
  const lt = V.latar[acakTetap(d, V.latar.length, 4)];
  return `Buatkan SATU gambar ilustrasi untuk buku pelajaran ${ctx.mapel} kelas ${ctx.kelas} SD (anak usia ±${Number(ctx.kelas) + 6} tahun)` +
    (it.judul_bab ? `, bab "${it.judul_bab}"` : '') + `.\n\n` +
    `ISI GAMBAR: ${d}\n\n` +
    `TOKOH: ikuti tokoh yang disebut di isi gambar. Bila ada tokoh dewasa atau teman, gambarkan sesuai perannya. Jika isi gambar tidak menyebut tokoh dewasa dan suasananya cocok, boleh tambahkan ${pd}.\n\n` +
    `PAKAIAN (WAJIB BERVARIASI, JANGAN seragam sekolah merah-putih kecuali isi gambar menyebut "seragam"): anak laki-laki memakai ${pa}; anak perempuan memakai ${pi}. Semua pakaian sopan dan menutup aurat sesuai usia.\n\n` +
    `LATAR: sesuai isi gambar; bila tidak disebutkan, gunakan ${lt}.\n\n` +
    `GAYA: ${ctx.gaya}\n\n` +
    `FORMAT: horizontal 4:3, resolusi tinggi, objek utama jelas dan mudah dihitung/dikenali anak, cocok dicetak di buku. Tanpa teks atau tulisan di dalam gambar.`;
}
function buatPromptSampul(ctx) {
  return `Buatkan ilustrasi SAMPUL buku pelajaran anak SD: ${ctx.mapel} kelas ${ctx.kelas}, judul buku "${ctx.judul}".\n\n` +
    `ISI GAMBAR: pemandangan halaman sekolah Islam yang asri — langit biru cerah berawan, matahari tersenyum, pepohonan dan bunga warna-warni, rumput hijau. Di tengah-bawah, seorang anak laki-laki muslim (memakai baju koko atau kemeja batik berwarna cerah dan peci) dan seorang anak perempuan muslim (memakai gamis atau tunik berwarna lembut dan jilbab menutup dada) duduk di rumput sedang belajar ${ctx.mapel} dengan gembira, ditemani seorang ustadzah yang tersenyum di dekat mereka (misalnya membaca buku, menghitung benda, atau menulis). Boleh ada tumpukan buku, tas sekolah, kupu-kupu, dan bintang kecil sebagai hiasan.\n\n` +
    `TATA LETAK: format POTRET rasio 5:7. Biarkan sepertiga bagian ATAS berupa langit yang lapang (untuk judul), dan sedikit ruang kosong di bagian BAWAH (untuk kolom nama).\n\n` +
    `GAYA: ${ctx.gaya}\n\n` +
    `PENTING: JANGAN menulis huruf, kata, angka, atau papan nama apa pun di gambar — judul ditambahkan sendiri.`;
}
function buatPromptMaskot(jenis, ctx) {
  const putra = jenis === 'PUTRA';
  return `Buatkan karakter MASKOT buku anak SD: seorang anak ${putra ? 'laki-laki' : 'perempuan'} muslim Indonesia usia 7 tahun bernama ${putra ? 'Ahmad' : 'Aisyah'}.\n\n` +
    `PENAMPILAN: ${putra ? 'rambut hitam rapi, memakai peci hitam, kemeja seragam SD putih lengan pendek dengan dasi merah, celana panjang merah, sepatu hitam, membawa tas punggung biru' : 'memakai jilbab putih menutup dada, baju seragam SD putih lengan panjang, rok panjang merah, sepatu hitam, memeluk buku berwarna merah muda'}. Wajah ceria, mata besar berbinar, pipi merona, tersenyum lebar.\n\n` +
    `POSE: berdiri SELURUH BADAN terlihat dari kepala sampai kaki, ${putra ? 'satu tangan melambai/mengepal semangat' : 'satu tangan melambai ramah'}, menghadap sedikit ke ${putra ? 'kanan' : 'kiri'}.\n\n` +
    `GAYA: kartun chibi lucu seperti ilustrasi buku anak, garis luar tebal dan rapi, warna cerah.\n\n` +
    `LATAR: PUTIH POLOS bersih (atau transparan), tanpa bayangan, tanpa objek lain, tanpa teks. Format persegi 1:1, karakter di tengah.`;
}

async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); }
  catch (e) { const t = document.createElement('textarea'); t.value = teks; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast('Prompt disalin. Tempel (⌘ + V) ke ChatGPT atau Gemini.');
}

/** Perkecil gambar sebelum diunggah (maks 1600 px, JPEG) */
function perkecilGambar(file, maks = 1600, pertahankanPng = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maks / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d');
      if (pertahankanPng) {
        g.drawImage(img, 0, 0, c.width, c.height);
        resolve({ base64: c.toDataURL('image/png').split(',')[1], mimeType: 'image/png', fileName: file.name.replace(/\.\w+$/, '') + '.png' });
      } else {
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        resolve({ base64: c.toDataURL('image/jpeg', 0.9).split(',')[1], mimeType: 'image/jpeg', fileName: file.name.replace(/\.\w+$/, '') + '.jpg' });
      }
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
    img.src = URL.createObjectURL(file);
  });
}
function pilihFile() {
  return new Promise(resolve => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp';
    inp.onchange = () => resolve(inp.files[0] || null); inp.click();
  });
}

Pages.aset = async (el) => {
  const id = hashParam('id');
  el.innerHTML = loadingCard();
  const list = (await API.call('listBuku')).data;
  if (!list.length) { el.innerHTML = `<div class="glass card empty"><div class="empty-ic">🖼️</div><h3>Belum ada buku</h3><a class="btn btn-gold" href="#/buku">＋ Buat buku</a></div>`; return; }
  const idAktif = id && list.find(b => b.id_buku === id) ? id : list[0].id_buku;
  if (!id) history.replaceState(null, '', `#/aset?id=${idAktif}`);

  el.innerHTML = loadingCard('Mengumpulkan gambar...');
  let G;
  try { G = (await API.call('listGambarBuku', { id_buku: idAktif })).data; }
  catch (err) { el.innerHTML = `<div class="glass card empty"><p>⚠️ ${esc(err.message)}</p></div>`; return; }
  const ctx = () => ({ mapel: G.mapel.nama_mapel, kelas: G.buku.kelas, judul: G.buku.judul, gaya: G.gaya });

  const draw = () => {
    const sudah = G.items.filter(x => x.fileId).length;
    el.innerHTML = `
      <div class="glass card toolbar-card">
        <label class="inline">Buku <select id="gb-buku">${list.map(b => `<option value="${esc(b.id_buku)}" ${b.id_buku === idAktif ? 'selected' : ''}>${esc(b.judul)} — Kelas ${esc(b.kelas)}</option>`).join('')}</select></label>
        <span class="chip chip-gold">${sudah}/${G.items.length} gambar terpasang</span>
        <div class="toolbar-actions"><a class="btn btn-ghost btn-sm" href="#/pratinjau?id=${esc(idAktif)}">📖 Pratinjau</a></div>
      </div>
      <div class="glass card">
        <div class="card-head"><h3>🎨 Cara pakai</h3></div>
        <ol class="howto">
          <li>Klik <b>📋 Salin Prompt</b> pada gambar yang ingin dibuat.</li>
          <li>Buka <b>ChatGPT</b> atau <b>Gemini</b>, tempel (⌘ + V), kirim. Unduh gambar hasilnya.</li>
          <li>Kembali ke sini, klik <b>⬆ Unggah</b>, pilih gambar tadi. Selesai — gambar langsung masuk pratinjau & cetakan.</li>
          <li>Mulailah dari <b>Maskot Ahmad & Aisyah</b> (cukup sekali untuk semua buku), lalu <b>Sampul</b>, lalu gambar isi.</li>
        </ol>
        <details><summary class="small"><b>Gaya gambar</b> (dipakai di semua prompt — ubah agar seragam)</summary>
          <textarea id="gb-gaya" rows="4">${esc(G.gaya)}</textarea>
          <div class="card-actions end"><button class="btn btn-ghost btn-sm" id="gb-gaya-save">Simpan gaya</button></div>
        </details>
      </div>

      <div class="grid cards gb-grid">
        <div class="glass card gb-card sampul">
          <div class="gb-thumb tall">${G.buku.url_sampul ? `<img src="${esc(G.buku.url_sampul)}">` : '<span>📚</span>'}</div>
          <div class="gb-meta"><span class="chip chip-gold">Sampul</span><p><b>Gambar sampul depan</b></p></div>
          <div class="card-actions">
            <button class="btn btn-ghost btn-sm" data-copy-sampul>📋 Salin Prompt</button>
            <button class="btn btn-gold btn-sm" data-up-sampul>⬆ Unggah</button>
            ${G.buku.url_sampul ? `<button class="btn btn-ghost btn-sm danger-text" data-del-sampul>Lepas</button>` : ''}
          </div>
        </div>
        ${['PUTRA', 'PUTRI'].map(j => {
          const url = (G.maskot || {})[j === 'PUTRA' ? 'putra' : 'putri'];
          return `<div class="glass card gb-card ${url ? 'done' : ''}">
            <div class="gb-thumb tall putih">${url ? `<img src="${esc(url)}" style="object-fit:contain">` : `<span>${j === 'PUTRA' ? '👦' : '🧕'}</span>`}</div>
            <div class="gb-meta"><span class="chip chip-gold">Maskot · semua buku</span><p><b>${j === 'PUTRA' ? 'Ahmad (putra)' : 'Aisyah (putri)'}</b> — muncul di sampul, papan judul, dan lembar latihan.</p></div>
            <div class="card-actions">
              <button class="btn btn-ghost btn-sm" data-copy-msk="${j}">📋 Salin Prompt</button>
              <button class="btn btn-gold btn-sm" data-up-msk="${j}">⬆ ${url ? 'Ganti' : 'Unggah'}</button>
              ${url ? `<button class="btn btn-ghost btn-sm danger-text" data-del-msk="${j}">Lepas</button>` : ''}
            </div></div>`;
        }).join('')}
        ${G.items.map((it, i) => `
          <div class="glass card gb-card ${it.fileId ? 'done' : ''}">
            <div class="gb-thumb">${it.url ? `<img src="${esc(it.url)}" loading="lazy">` : '<span>🖼️</span>'}</div>
            <div class="gb-meta"><span class="chip">Bab ${it.no_bab || '-'} · ${esc(it.rubrik)}</span><p>${esc(it.deskripsi)}</p></div>
            <div class="card-actions">
              <button class="btn btn-ghost btn-sm" data-copy="${i}">📋 Salin Prompt</button>
              <button class="btn btn-gold btn-sm" data-up="${i}">⬆ ${it.fileId ? 'Ganti' : 'Unggah'}</button>
              ${it.fileId ? `<button class="btn btn-ghost btn-sm danger-text" data-del="${i}">Lepas</button>` : ''}
            </div>
          </div>`).join('')}
      </div>
      ${!G.items.length ? `<div class="glass card empty"><p class="muted">Belum ada penanda <b>[Gambar: ...]</b> di buku ini. Tulis bab dengan AI dulu, atau tambahkan baris <code>[Gambar: deskripsi]</code> sendiri di editor.</p></div>` : ''}`;

    $('#gb-buku', el).onchange = e => go('aset', { id: e.target.value });
    $('#gb-gaya-save', el).onclick = async () => {
      try { const r = await API.call('savePengaturan', { GAYA_GAMBAR: $('#gb-gaya', el).value }, { loading: 'Menyimpan...' }); G.gaya = r.data.GAYA_GAMBAR; State.boot.pengaturan = r.data; toast('Gaya gambar disimpan.'); }
      catch (err) { toast(err.message, 'error'); }
    };
    $('[data-copy-sampul]', el).onclick = () => salin(buatPromptSampul(ctx()));
    $('[data-up-sampul]', el).onclick = async () => {
      const f = await pilihFile(); if (!f) return;
      try { const g = await perkecilGambar(f); const r = await API.call('uploadSampul', { id_buku: idAktif, ...g }, { loading: 'Mengunggah sampul...' }); G.buku.url_sampul = r.data.url; toast(r.message); draw(); }
      catch (err) { toast(err.message, 'error'); }
    };
    $('[data-del-sampul]', el)?.addEventListener('click', async () => {
      try { await API.call('uploadSampul', { id_buku: idAktif, hapus: true }); G.buku.url_sampul = ''; draw(); } catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-copy-msk]', el).forEach(b => b.onclick = () => salin(buatPromptMaskot(b.dataset.copyMsk, ctx())));
    $$('[data-up-msk]', el).forEach(b => b.onclick = async () => {
      const f = await pilihFile(); if (!f) return;
      try {
        const g = await perkecilGambar(f, 1000, true);
        const r = await API.call('uploadMaskot', { jenis: b.dataset.upMsk, ...g }, { loading: 'Mengunggah maskot...' });
        G.maskot = G.maskot || {}; G.maskot[b.dataset.upMsk === 'PUTRA' ? 'putra' : 'putri'] = r.data.url; toast(r.message); draw();
      } catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-del-msk]', el).forEach(b => b.onclick = async () => {
      try { await API.call('uploadMaskot', { jenis: b.dataset.delMsk, hapus: true }); G.maskot[b.dataset.delMsk === 'PUTRA' ? 'putra' : 'putri'] = ''; draw(); }
      catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-copy]', el).forEach(b => b.onclick = () => salin(buatPrompt(G.items[Number(b.dataset.copy)], ctx())));
    $$('[data-up]', el).forEach(b => b.onclick = async () => {
      const it = G.items[Number(b.dataset.up)];
      const f = await pilihFile(); if (!f) return;
      try {
        const g = await perkecilGambar(f);
        const r = await API.call('uploadGambar', { id_konten: it.id_konten, index: it.index, ...g }, { loading: 'Mengunggah gambar...' });
        it.fileId = r.data.fileId; it.url = r.data.url; toast(r.message); draw();
      } catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-del]', el).forEach(b => b.onclick = async () => {
      const it = G.items[Number(b.dataset.del)];
      try { await API.call('hapusGambar', { id_konten: it.id_konten, index: it.index }); it.fileId = ''; it.url = ''; draw(); }
      catch (err) { toast(err.message, 'error'); }
    });
  };
  draw();
};
