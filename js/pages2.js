// ============================================
// HALAMAN: DAFTAR BUKU, EDITOR, CETAK
// ============================================
const STATUS_BUKU_CLS = { 'Baru': 's-none', 'Outline': 's-outline', 'Draf AI': 's-draf', 'Diedit': 's-edit', 'Final': 's-final', 'Dicetak': 's-cetak' };
const STATUS_BAB_CLS = { 'Kosong': 's-none', 'Draf AI': 's-draf', 'Diedit': 's-edit', 'Final': 's-final' };
const loadingCard = (t = 'Memuat...') => `<div class="glass card empty"><div class="spinner sm"></div><p class="muted">${esc(t)}</p></div>`;

function kartuBuku(b) {
  const m = cariMapel(b.id_mapel) || {};
  const persen = Number(b.persen_progres || 0);
  return `
    <div class="glass card mapel-card book-card" style="--c:${esc(m.warna_tema || '#2A9D8F')}">
      <div class="mapel-top"><span class="mapel-badge">${esc(m.singkatan || '?')} · Kelas ${esc(b.kelas)}</span>
        <span class="cell ${STATUS_BUKU_CLS[b.status] || ''}">${esc(b.status)}</span></div>
      <h3>${esc(b.judul)}</h3>
      <p class="muted small">${esc(b.subjudul || '')}</p>
      <div class="bar-row"><span>${b.bab_selesai ?? '-'}/${b.jumlah_bab ?? '-'}</span><div class="bar"><i style="width:${persen}%;background:${esc(m.warna_tema || '#2A9D8F')}"></i></div><b>${persen}%</b></div>
      <div class="card-actions">
        <a class="btn btn-gold btn-sm" href="#/editor?id=${esc(b.id_buku)}">✍️ Editor</a>
        <a class="btn btn-ghost btn-sm" href="#/cetak?id=${esc(b.id_buku)}">🖨️ Cetak</a>
        <button class="btn btn-ghost btn-sm danger-text" data-del-buku="${esc(b.id_buku)}">🗑</button>
      </div>
    </div>`;
}

// ============================================
// DAFTAR BUKU
// ============================================
Pages.buku = async (el) => {
  el.innerHTML = loadingCard('Memuat daftar buku...');
  let list = (await API.call('listBuku')).data;

  const draw = () => {
    el.innerHTML = `
      <div class="toolbar"><p class="muted">Satu buku = satu mapel × satu kelas × satu tahun ajaran.</p>
        <button class="btn btn-gold" id="add-buku">＋ Buat Buku Baru</button></div>
      ${list.length ? `<div class="grid cards">${list.map(kartuBuku).join('')}</div>` :
        `<div class="glass card empty"><div class="empty-ic">📚</div><h3>Belum ada buku</h3>
         <p class="muted">Mulai dengan buku pertama, misalnya <b>Matematika Kelas 1</b>.</p></div>`}`;
    $('#add-buku', el).onclick = formBuku;
    $$('[data-del-buku]', el).forEach(b => b.onclick = async () => {
      const bk = list.find(x => x.id_buku === b.dataset.delBuku);
      if (!(await confirmDialog(`Hapus buku "${bk.judul}" beserta semua bab dan isinya? Tidak bisa dibatalkan.`))) return;
      try { await API.call('deleteBuku', { id_buku: bk.id_buku }, { loading: 'Menghapus buku...' }); list = list.filter(x => x !== bk); toast('Buku dihapus.'); draw(); }
      catch (err) { toast(err.message, 'error'); }
    });
  };

  const formBuku = () => {
    const fokus = Number(State.boot.pengaturan.KELAS_FOKUS || 1);
    openModal({
      title: 'Buat Buku Baru',
      body: `<div class="form-grid">
        <label>Mapel<select name="id_mapel">${mapelAktif().map(m => `<option value="${esc(m.id_mapel)}">${esc(m.nama_mapel)}</option>`).join('')}</select></label>
        <label>Kelas<select name="kelas">${[1, 2, 3, 4, 5, 6].map(k => `<option ${k === fokus ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="span2">Judul buku <small class="muted">(kosongkan → otomatis "Mapel untuk Kelas n")</small><input name="judul" placeholder="mis. Asyiknya Belajar Matematika"></label>
        <label class="span2">Subjudul <small class="muted">(opsional)</small><input name="subjudul" placeholder="Buku Siswa · Sekolah Dasar Quran Nufais"></label>
      </div>`,
      buttons: [{ label: 'Batal' }, { label: 'Buat Buku', cls: 'btn-gold', onClick: async (md) => {
        const r = await API.call('createBuku', formData(md.el), { loading: 'Membuat buku...' });
        toast(r.message);
        go('editor', { id: r.data.id_buku });
      } }]
    });
  };
  draw();
};

// ============================================
// EDITOR BUKU
// ============================================
Pages.editor = async (el) => {
  const id = hashParam('id');
  if (!id) {
    el.innerHTML = loadingCard();
    const list = (await API.call('listBuku')).data;
    el.innerHTML = list.length
      ? `<p class="muted">Pilih buku yang ingin dikerjakan:</p><div class="grid cards">${list.map(kartuBuku).join('')}</div>`
      : `<div class="glass card empty"><div class="empty-ic">✍️</div><h3>Belum ada buku</h3><a class="btn btn-gold" href="#/buku">＋ Buat buku dulu</a></div>`;
    return;
  }

  el.innerHTML = loadingCard('Membuka buku...');
  let B = (await API.call('getBuku', { id_buku: id })).data;
  let pilih = hashParam('bab') || (B.bab[0]?.id_bab) || 'outline';
  const tpMap = () => Object.fromEntries(B.tp.map(t => [t.id_tp, t]));

  const setPilih = (v) => { pilih = v; history.replaceState(null, '', `#/editor?id=${id}&bab=${v}`); drawSide(); drawMain(); };

  el.innerHTML = `
    <div class="editor-grid">
      <aside class="glass card editor-side" id="ed-side"></aside>
      <section class="editor-main" id="ed-main"></section>
    </div>`;
  const side = $('#ed-side', el), main = $('#ed-main', el);

  // ---------- Panel kiri: daftar bab ----------
  const drawSide = () => {
    const m = B.mapel;
    side.innerHTML = `
      <div class="ed-book" style="--c:${esc(m.warna_tema)}">
        <span class="mapel-badge">${esc(m.singkatan)} · Kelas ${esc(B.buku.kelas)}</span>
        <h3>${esc(B.buku.judul)}</h3>
        <div class="bar-row"><span>${esc(B.buku.status)}</span><div class="bar"><i style="width:${Number(B.buku.persen_progres || 0)}%;background:${esc(m.warna_tema)}"></i></div><b>${Number(B.buku.persen_progres || 0)}%</b></div>
        <button class="btn btn-ghost btn-sm" id="ed-info">⚙ Judul & ukuran</button>
      </div>
      <div class="nav-group">Bab</div>
      <ul class="bab-list">
        ${B.bab.map((b, i) => `
          <li class="${pilih === b.id_bab ? 'active' : ''}" data-bab="${esc(b.id_bab)}">
            <span class="bab-no">${esc(b.no_bab)}</span>
            <span class="grow">${esc(b.judul_bab)}${b.dalil_belum ? `<small class="warn-text">⚠ ${b.dalil_belum} dalil belum dicek</small>` : ''}</span>
            <span class="cell ${STATUS_BAB_CLS[b.status] || ''}">${esc(b.status)}</span>
            <span class="sort-btns"><button class="icon-btn sm" data-up="${i}" ${i === 0 ? 'disabled' : ''}>▲</button><button class="icon-btn sm" data-dn="${i}" ${i === B.bab.length - 1 ? 'disabled' : ''}>▼</button></span>
          </li>`).join('') || `<li class="muted small">Belum ada bab.</li>`}
      </ul>
      <div class="side-actions">
        <button class="btn btn-ghost btn-sm" id="ed-add-bab">＋ Bab</button>
        <button class="btn btn-ghost btn-sm ${pilih === 'outline' ? 'active-btn' : ''}" id="ed-outline">✨ Outline AI</button>
      </div>
      <div class="nav-group">Buku</div>
      <ul class="bab-list">
        <li class="${pilih === 'bagian' ? 'active' : ''}" data-bab="bagian"><span class="bab-no">📄</span><span class="grow">Bagian awal & akhir</span></li>
      </ul>
      ${B.belumTercakup.length ? `<div class="warn-box">⚠ ${B.belumTercakup.length} TP belum masuk bab mana pun: ${B.belumTercakup.map(t => esc(t.kode_tp)).join(', ')}</div>` : (B.bab.length ? `<div class="ok-box">✅ Semua TP sudah tercakup.</div>` : '')}
      <div class="side-actions">
        <a class="btn btn-gold btn-sm" href="#/pratinjau?id=${esc(id)}">📖 Pratinjau</a>
        <a class="btn btn-ghost btn-sm" href="#/aset?id=${esc(id)}">🖼️ Gambar</a>
        <a class="btn btn-ghost btn-sm" href="#/cetak?id=${esc(id)}">🖨️ Cetak</a>
      </div>`;

    $$('[data-bab]', side).forEach(li => li.onclick = (e) => { if (e.target.closest('button')) return; setPilih(li.dataset.bab); });
    const geser = async (i, arah) => {
      const ids = B.bab.map(b => b.id_bab); const j = i + arah;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      try { B = (await API.call('reorderBab', { id_buku: id, ids }, { loading: 'Mengubah urutan...' })).data; drawSide(); }
      catch (err) { toast(err.message, 'error'); }
    };
    $$('[data-up]', side).forEach(b => b.onclick = () => geser(Number(b.dataset.up), -1));
    $$('[data-dn]', side).forEach(b => b.onclick = () => geser(Number(b.dataset.dn), 1));
    $('#ed-add-bab', side).onclick = () => formBab();
    $('#ed-outline', side).onclick = () => setPilih('outline');
    $('#ed-info', side).onclick = formInfo;
  };

  // ---------- Form info buku ----------
  const formInfo = () => openModal({
    title: 'Judul & Ukuran Buku',
    body: `<div class="form-grid">
      <label class="span2">Judul<input name="judul" value="${esc(B.buku.judul)}"></label>
      <label class="span2">Subjudul<input name="subjudul" value="${esc(B.buku.subjudul)}"></label>
      <label>Tahun ajaran<input name="tahun_ajaran" value="${esc(B.buku.tahun_ajaran)}"></label>
      <label>Ukuran huruf isi (pt)<input name="ukuran_font" type="number" min="10" max="20" value="${esc(B.buku.ukuran_font)}"></label>
      <label>Lebar halaman (cm)<input name="lebar_cm" type="number" step="0.1" value="${esc(B.buku.lebar_cm)}"></label>
      <label>Tinggi halaman (cm)<input name="tinggi_cm" type="number" step="0.1" value="${esc(B.buku.tinggi_cm)}"></label>
      <label>Huruf judul<input name="font_judul" value="${esc(B.buku.font_judul)}"></label>
      <label>Huruf isi<input name="font_isi" value="${esc(B.buku.font_isi)}"></label>
    </div>`,
    buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
      const r = await API.call('updateBuku', { id_buku: id, ...formData(md.el) }, { loading: 'Menyimpan...' });
      B.buku = r.data; toast(r.message); drawSide();
    } }]
  });

  // ---------- Form bab (tambah/edit) ----------
  const formBab = (b = {}) => {
    const dipilih = new Set((b.id_tp_terkait || '').split(',').filter(Boolean));
    openModal({
      title: b.id_bab ? `Edit Bab ${b.no_bab}` : 'Tambah Bab',
      body: `<div class="form-grid">
        <label class="span2">Judul bab<input name="judul_bab" value="${esc(b.judul_bab)}"></label>
        <label class="span2">Tujuan bab<textarea name="tujuan_bab" rows="2">${esc(b.tujuan_bab)}</textarea></label>
        <div class="span2"><label>TP yang dicakup bab ini</label>
          <div class="tp-pick">${B.tp.map(t => `<label class="check"><input type="checkbox" value="${esc(t.id_tp)}" ${dipilih.has(t.id_tp) ? 'checked' : ''}> <b>${esc(t.kode_tp)}</b> ${esc(t.deskripsi_tp)}</label>`).join('') || '<p class="muted small">Belum ada TP untuk kelas ini.</p>'}</div>
        </div>
      </div>`,
      buttons: [
        ...(b.id_bab ? [{ label: '🗑 Hapus Bab', cls: 'btn-danger', onClick: async () => {
          if (!(await confirmDialog(`Hapus Bab ${b.no_bab} beserta isinya?`))) return false;
          B = (await API.call('deleteBab', { id_bab: b.id_bab }, { loading: 'Menghapus...' })).data;
          toast('Bab dihapus.'); setPilih(B.bab[0]?.id_bab || 'outline');
        } }] : []),
        { label: 'Batal' },
        { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
          const d = { judul_bab: $('[name=judul_bab]', md.el).value, tujuan_bab: $('[name=tujuan_bab]', md.el).value, id_tp: $$('.tp-pick input:checked', md.el).map(c => c.value) };
          if (b.id_bab) d.id_bab = b.id_bab; else d.id_buku = id;
          const r = await API.call('saveBab', d, { loading: 'Menyimpan bab...' });
          B = r.data; toast(r.message);
          if (!b.id_bab) setPilih(B.bab[B.bab.length - 1].id_bab); else { drawSide(); drawMain(); }
        } }
      ]
    });
  };

  // ---------- Panel kanan ----------
  const drawMain = () => {
    if (pilih === 'outline') return drawOutline();
    if (pilih === 'bagian') return drawBagian();
    if (!B.bab.find(b => b.id_bab === pilih)) return setPilih(B.bab[0]?.id_bab || 'outline');
    return drawBab(pilih);
  };

  // ===== Outline AI =====
  const drawOutline = () => {
    let usulan = [];
    const tm = tpMap();
    main.innerHTML = `
      <div class="glass card">
        <div class="card-head"><h3>✨ Outline Buku dengan AI</h3><span class="chip">${B.tp.length} TP kelas ${esc(B.buku.kelas)}</span></div>
        ${!B.tp.length ? `<div class="warn-box">Belum ada TP kelas ${esc(B.buku.kelas)} untuk ${esc(B.mapel.nama_mapel)}. <a href="#/cptp">Isi TP dulu →</a></div>` : `
        <p class="muted small">AI menyusun daftar bab satu tahun dari TP kelas ${esc(B.buku.kelas)}. Hasilnya bisa diubah sebelum disimpan.</p>
        <div class="row-inline"><label class="inline">Jumlah bab <input type="number" id="ol-n" min="3" max="16" value="${Math.max(3, Math.min(12, Math.ceil(B.tp.length * 0.8)))}"></label>
          <button class="btn btn-gold" id="ol-go">✨ Buat Outline</button></div>
        ${B.bab.length ? `<div class="warn-box">Buku ini sudah punya ${B.bab.length} bab. Menyimpan outline baru akan <b>mengganti</b> semua bab lama.</div>` : ''}
        <div id="ol-prev"></div>`}
      </div>`;
    if (!B.tp.length) return;

    const renderPrev = () => {
      const box = $('#ol-prev', main);
      if (!usulan.length) { box.innerHTML = ''; return; }
      const tercakup = new Set(usulan.flatMap(u => u.id_tp));
      const kurang = B.tp.filter(t => !tercakup.has(t.id_tp));
      box.innerHTML = `
        <div class="ol-list">${usulan.map((u, i) => `
          <div class="ol-row" data-i="${i}">
            <span class="bab-no">${i + 1}</span>
            <div class="grow">
              <input class="ol-judul" value="${esc(u.judul_bab)}">
              <textarea class="ol-tujuan" rows="2">${esc(u.tujuan_bab)}</textarea>
              <div class="tp-chips">${B.tp.map(t => `<label class="chip-check ${u.id_tp.includes(t.id_tp) ? 'on' : ''}"><input type="checkbox" value="${esc(t.id_tp)}" ${u.id_tp.includes(t.id_tp) ? 'checked' : ''}>${esc(t.kode_tp)}</label>`).join('')}</div>
            </div>
            <button class="icon-btn sm" data-hapus="${i}" title="Hapus">✕</button>
          </div>`).join('')}</div>
        ${kurang.length ? `<div class="warn-box">⚠ TP belum tercakup: ${kurang.map(t => esc(t.kode_tp)).join(', ')}. Centang di salah satu bab.</div>` : `<div class="ok-box">✅ Semua TP tercakup.</div>`}
        <div class="card-actions end">
          <button class="btn btn-ghost" id="ol-add">＋ Tambah baris</button>
          ${B.bab.length ? `<label class="check"><input type="checkbox" id="ol-hapus"> hapus isi bab lama</label>` : ''}
          <button class="btn btn-gold" id="ol-save">💾 Simpan Outline</button>
        </div>`;
      const sync = () => {
        $$('.ol-row', box).forEach(r => {
          const u = usulan[Number(r.dataset.i)];
          u.judul_bab = $('.ol-judul', r).value; u.tujuan_bab = $('.ol-tujuan', r).value;
          u.id_tp = $$('.tp-chips input:checked', r).map(c => c.value);
        });
      };
      $$('.tp-chips input', box).forEach(c => c.onchange = () => { sync(); renderPrev(); });
      $$('[data-hapus]', box).forEach(b => b.onclick = () => { sync(); usulan.splice(Number(b.dataset.hapus), 1); renderPrev(); });
      $('#ol-add', box).onclick = () => { sync(); usulan.push({ judul_bab: '', tujuan_bab: '', id_tp: [] }); renderPrev(); };
      $('#ol-save', box).onclick = async () => {
        sync();
        try {
          const r = await API.call('saveOutline', { id_buku: id, bab: usulan, hapusIsi: $('#ol-hapus', box)?.checked }, { loading: 'Menyimpan outline...' });
          B = r.data; toast(r.message); setPilih(B.bab[0].id_bab);
        } catch (err) { toast(err.message, 'error'); }
      };
    };

    $('#ol-go', main).onclick = async () => {
      try {
        const r = await API.call('aiOutline', { id_buku: id, jumlah_bab: $('#ol-n', main).value }, { loading: 'AI sedang menyusun outline...' });
        usulan = r.data.items; toast(r.message); renderPrev();
      } catch (err) { toast(err.message, 'error'); }
    };
    void tm;
  };

  // ===== Isi Bab =====
  const autoTinggi = (ta) => { ta.style.height = 'auto'; ta.style.height = Math.max(80, ta.scrollHeight + 4) + 'px'; };

  const drawBab = async (id_bab) => {
    const bab = B.bab.find(b => b.id_bab === id_bab);
    const tm = tpMap();
    main.innerHTML = loadingCard('Membuka bab...');
    let D;
    try { D = (await API.call('getBab', { id_bab })).data; } catch (err) { main.innerHTML = `<div class="glass card empty"><p>⚠️ ${esc(err.message)}</p></div>`; return; }
    if (pilih !== id_bab) return; // pengguna sudah pindah bab
    const adaIsi = Object.values(D.konten).some(k => String(k.isi).trim());

    main.innerHTML = `
      <div class="glass card bab-head" style="--c:${esc(B.mapel.warna_tema)}">
        <div class="card-head">
          <div><span class="chip">BAB ${esc(bab.no_bab)}</span> <h3 class="inline-h">${esc(bab.judul_bab)}</h3></div>
          <div class="card-actions" style="margin:0">
            <select id="bab-status" class="sel-sm">${['Kosong', 'Draf AI', 'Diedit', 'Final'].map(s => `<option ${bab.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
            <button class="btn btn-ghost btn-sm" id="bab-edit">✎ Edit bab</button>
          </div>
        </div>
        <p class="muted">${esc(bab.tujuan_bab || '')}</p>
        <div class="tp-chips">${(bab.id_tp_terkait || '').split(',').filter(Boolean).map(t => tm[t] ? `<span class="chip" title="${esc(tm[t].deskripsi_tp)}">${esc(tm[t].kode_tp)}</span>` : '').join('') || '<span class="muted small">Belum ada TP dipilih</span>'}</div>
        <div class="card-actions">
          <button class="btn btn-gold" id="bab-ai">✨ ${adaIsi ? 'Tulis Ulang Bab dengan AI' : 'Tulis Bab dengan AI'}</button>
        </div>
      </div>
      ${!adaIsi ? `<div class="glass card empty"><div class="empty-ic">✨</div><p class="muted">Bab ini masih kosong. Klik <b>Tulis Bab dengan AI</b> (±30–60 detik), atau isi manual di bawah.</p></div>` : ''}
      <div id="rubrik-list">${D.rubrik.map(r => blokRubrik(r, D.konten[r.id_rubrik])).join('')}</div>`;

    // Status & edit bab
    $('#bab-status', main).onchange = async (e) => {
      try { B = (await API.call('saveBab', { id_bab, status: e.target.value })).data; toast('Status bab: ' + e.target.value); drawSide(); }
      catch (err) { toast(err.message, 'error'); }
    };
    $('#bab-edit', main).onclick = () => formBab(bab);
    $('#bab-ai', main).onclick = () => perintahAI(id_bab, adaIsi);
    // Rubrik
    $$('.rubrik-block', main).forEach(blk => {
      const id_rubrik = blk.dataset.rubrik;
      const ta = $('textarea.isi', blk);
      autoTinggi(ta);
      let terakhir = ta.value;
      const ind = $('.saved', blk);
      ta.oninput = () => { autoTinggi(ta); ind.textContent = '● belum disimpan'; ind.className = 'saved dirty'; };
      ta.onblur = async () => {
        if (ta.value === terakhir) return;
        ind.textContent = 'menyimpan...';
        try {
          const k = D.konten[id_rubrik];
          const r = await API.call('saveKonten', k ? { id_konten: k.id_konten, isi: ta.value } : { id_bab, id_rubrik, isi: ta.value });
          D.konten[id_rubrik] = r.data; terakhir = ta.value;
          ind.textContent = '✓ tersimpan'; ind.className = 'saved ok';
          if (bab.status === 'Kosong') { bab.status = 'Draf AI'; drawSide(); }
        } catch (err) { ind.textContent = '⚠ gagal'; ind.className = 'saved dirty'; toast(err.message, 'error'); }
      };
      $('[data-ulang]', blk)?.addEventListener('click', () => tulisUlang(D, id_rubrik, blk));
      $('[data-caridalil]', blk)?.addEventListener('click', () => cariDalil(D, id_rubrik, blk, bab, id_bab));
      $('[data-keg]', blk)?.addEventListener('click', () => sisipKegiatan($('textarea.isi', blk)));
      $('[data-dalil]', blk)?.addEventListener('click', async () => {
        const k = D.konten[id_rubrik];
        try {
          const r = await API.call('cekDalil', { id_konten: k.id_konten, ok: true });
          D.konten[id_rubrik] = r.data; toast(r.message);
          $('.dalil-box', blk).outerHTML = `<div class="ok-box small">✅ Ayat/hadits sudah dicek</div>`;
          const bb = B.bab.find(x => x.id_bab === id_bab); if (bb && bb.dalil_belum) { bb.dalil_belum--; drawSide(); }
        } catch (err) { toast(err.message, 'error'); }
      });
      if (/uji/i.test(blk.dataset.nama)) editorSoal(blk, D, id_bab);
      stripGambar(blk, D, id_rubrik, bab);
      ta.addEventListener('blur', () => setTimeout(() => stripGambar(blk, D, id_rubrik, bab), 900));
    });
  };

  // ----- Kartu kecil gambar: salin prompt & unggah langsung dari editor -----
  const stripGambar = (blk, D, id_rubrik, bab) => {
    const box = $('.img-strip', blk);
    const k = D.konten[id_rubrik];
    const items = parseGambarFE(k ? k.isi : '');
    if (!items.length) { box.innerHTML = ''; return; }
    const ctx = { mapel: B.mapel.nama_mapel, kelas: B.buku.kelas, judul: B.buku.judul, gaya: State.boot.pengaturan.GAYA_GAMBAR || '' };
    box.innerHTML = items.map((g, i) => `
      <span class="img-chip ${g.fileId ? 'ok' : ''}">${g.fileId ? '✅' : '🖼️'} <span title="${esc(g.deskripsi)}">${esc(g.deskripsi)}</span>
        <button data-cp="${i}">📋 Prompt</button><button data-ug="${i}">⬆ ${g.fileId ? 'Ganti' : 'Unggah'}</button></span>`).join('');
    $$('[data-cp]', box).forEach(b => b.onclick = () => salin(buatPrompt({ ...items[Number(b.dataset.cp)], judul_bab: bab.judul_bab }, ctx)));
    $$('[data-ug]', box).forEach(b => b.onclick = async () => {
      const ta = $('textarea.isi', blk);
      if (ta.value !== D.konten[id_rubrik].isi) { toast('Simpan teks dulu (klik di luar kotak), lalu unggah gambar.', 'info'); return; }
      const f = await pilihFile(); if (!f) return;
      try {
        const g = await perkecilGambar(f);
        const r = await API.call('uploadGambar', { id_konten: D.konten[id_rubrik].id_konten, index: Number(b.dataset.ug), ...g }, { loading: 'Mengunggah gambar...' });
        D.konten[id_rubrik] = r.data.konten; ta.value = r.data.konten.isi; autoTinggi(ta);
        toast(r.message); stripGambar(blk, D, id_rubrik, bab);
      } catch (err) { toast(err.message, 'error'); }
    });
  };

  // ----- Jendela pilihan perintah sebelum AI menulis bab -----
  const PRESET_AI = [
    { id: 'subbab', t: 'Bagi materi menjadi 2–3 subbab', p: 'Bagi materi Ayo Memahami menjadi 2–3 subbab bertahap (beri judul subbab dengan **tebal**), dan akhiri setiap subbab dengan 2–3 soal latihan singkat berjudul "Ayo Berlatih".' },
    { id: 'contoh', t: 'Tambah contoh soal bertahap', p: 'Tambahkan "Contoh" yang diselesaikan langkah demi langkah (1., 2., 3.) sebelum latihan, dari yang paling mudah.' },
    { id: 'variasi', t: 'Variasi latihan anak (menjodohkan, mewarnai, dll.)', p: 'Variasikan bentuk latihan di Ayo Mencoba: menjodohkan, melingkari, mewarnai, menebalkan angka/huruf, mencentang [ ], benar-salah, dan mengisi titik-titik. Tulis instruksinya jelas.' },
    { id: 'cerita', t: 'Buka dengan cerita Ahmad & Aisyah', p: 'Awali Pembuka Bab dengan cerita pendek (4–6 kalimat) tentang Ahmad dan Aisyah dalam kehidupan sehari-hari yang memancing rasa ingin tahu.' },
    { id: 'kisah', t: 'Sisipkan kisah teladan nabi/sahabat', p: 'Sisipkan satu kisah teladan singkat dari Nabi Muhammad ﷺ atau sahabat yang relevan dengan materi; gunakan hanya kisah yang masyhur dan shahih, sebutkan sumbernya.' },
    { id: 'hots', t: 'Tambah soal cerita bernalar (HOTS)', p: 'Tambahkan 1–2 soal cerita bernalar (HOTS/numerasi-literasi) dengan stimulus cerita atau gambar di Uji Kemampuan dan Pengayaan.' },
    { id: 'kunci', t: 'Tambah "Kata Kunci" bab', p: 'Di awal Ayo Memahami, tambahkan baris "**Kata Kunci:**" berisi 3–5 kata penting bab ini, lalu jelaskan artinya dengan bahasa anak.' },
    { id: 'sederhana', t: 'Bahasa lebih sederhana', p: 'Gunakan bahasa yang lebih sederhana lagi: kalimat sangat pendek, satu ide per kalimat, banyak ajakan.' },
    { id: 'gambar1', t: 'Gambar cukup 1–2 saja', p: 'Cukup 1–2 saran gambar untuk seluruh bab.' },
    { id: 'gambar3', t: 'Lebih banyak gambar (4–5)', p: 'Sediakan 4–5 saran gambar yang beragam suasana dan komposisinya.' }
  ];
  const perintahAI = (id_bab, adaIsi) => {
    let terakhir = [];
    try { terakhir = JSON.parse(localStorage.getItem('biw_preset_ai') || '[]'); } catch (e) { }
    const nSoal = Number(B.buku.kelas) <= 2 ? 5 : 8;
    openModal({
      title: `✨ Tulis Bab ${B.bab.find(b => b.id_bab === id_bab)?.no_bab || ''} dengan AI`, wide: true,
      body: `
        <p class="muted small">Centang yang Bapak inginkan, atau tulis perintah sendiri. AI akan mengikutinya saat menulis bab ini.</p>
        <div class="preset-grid">${PRESET_AI.map(p => `<label class="preset ${terakhir.includes(p.id) ? 'on' : ''}"><input type="checkbox" value="${p.id}" ${terakhir.includes(p.id) ? 'checked' : ''}> ${esc(p.t)}</label>`).join('')}</div>
        <div class="form-grid" style="margin-top:12px">
          <label>Jumlah soal Uji Kemampuan<input type="number" id="ai-nsoal" min="3" max="20" value="${nSoal}"></label>
          <div></div>
          <label class="span2">Perintah tambahan untuk bab ini <small class="muted">(opsional)</small>
            <textarea id="ai-ins" rows="3" placeholder="mis. tambahkan contoh menghitung butir kurma saat berbuka puasa; gunakan latar pasar; sebutkan nama teman: Umar dan Fatimah"></textarea></label>
          <label class="span2">Instruksi tetap untuk SEMUA bab buku ini <small class="muted">(tersimpan otomatis)</small>
            <textarea id="ai-ins-buku" rows="2" placeholder="mis. selalu pakai tokoh Ahmad & Aisyah; contoh bertema kehidupan pesantren; satuan rupiah">${esc(B.instruksi_buku || '')}</textarea></label>
          ${adaIsi ? `<label class="check span2"><input type="checkbox" id="ai-timpa"> Timpa juga bagian yang sudah saya edit</label>` : ''}
        </div>`,
      onOpen: (md) => $$('.preset input', md.el).forEach(c => c.onchange = () => c.parentElement.classList.toggle('on', c.checked)),
      buttons: [{ label: 'Batal' }, { label: '✨ Tulis Sekarang', cls: 'btn-gold', onClick: async (md) => {
        const dipilih = $$('.preset input:checked', md.el).map(c => c.value);
        try { localStorage.setItem('biw_preset_ai', JSON.stringify(dipilih)); } catch (e) { }
        const instruksi = [...PRESET_AI.filter(p => dipilih.includes(p.id)).map(p => '- ' + p.p), $('#ai-ins', md.el).value.trim() ? '- ' + $('#ai-ins', md.el).value.trim() : ''].filter(Boolean).join('\n');
        const insBuku = $('#ai-ins-buku', md.el).value;
        const timpa = $('#ai-timpa', md.el)?.checked;
        const jumlahSoal = $('#ai-nsoal', md.el).value;
        md.close();
        try {
          const r = await API.call('aiTulisBab', { id_bab, timpaEdit: timpa, instruksi, jumlahSoal, simpanInstruksiBuku: insBuku !== (B.instruksi_buku || '') ? insBuku : undefined },
            { loading: 'AI sedang menulis bab sesuai perintah... (±30–60 detik)' });
          toast(r.message);
          B = (await API.call('getBuku', { id_buku: id })).data; drawSide(); drawBab(id_bab);
        } catch (err) { toast(err.message, 'error'); }
      } }]
    });
  };

  const blokRubrik = (r, k) => `
    <div class="glass card rubrik-block" data-rubrik="${esc(r.id_rubrik)}" data-nama="${esc(r.nama_rubrik)}">
      <div class="card-head">
        <div class="rb-title"><span class="rb-ic">${esc(r.ikon)}</span><div><b>${esc(r.nama_rubrik)}</b><small class="muted">${esc(r.deskripsi)}</small></div></div>
        <div class="card-actions" style="margin:0">
          <span class="saved">${k ? (k.diedit === 'Y' ? '✎ diedit' : (k.sumber_ai === 'Y' ? '🤖 dari AI' : '')) : ''}</span>
          ${/ayat|hadits|dalil/i.test(r.nama_rubrik) ? `<button class="btn btn-gold btn-sm" data-caridalil>🔎 Cari Ayat/Hadits</button>` : ''}
          ${k && String(k.isi).trim() ? `<button class="btn btn-ghost btn-sm" data-ulang>↻ Tulis ulang</button>` : ''}
        </div>
      </div>
      ${k && k.perlu_cek_dalil === 'Y' ? `<div class="warn-box dalil-box">⚠ Bagian ini berisi ayat/hadits dari AI. Periksa teks Arab, terjemahan, dan rujukannya. <button class="btn btn-gold btn-sm" data-dalil>✓ Sudah saya cek</button></div>` : ''}
      <textarea class="isi" placeholder="Belum ada isi. Ketik di sini atau gunakan AI.">${esc(k ? k.isi : '')}</textarea>
      <div class="img-strip"></div>
      <div class="keg-bar"><button class="btn btn-ghost btn-sm" data-keg>🧩 Sisipkan kegiatan</button>
        <span class="muted tiny">Format: baris kosong = paragraf baru · "- " = poin · "1. " = langkah · **tebal** · [Gambar: ...] = gambar (jangan hapus bagian "| id=..." bila gambar sudah diunggah)</span></div>
    </div>`;

  const tulisUlang = (D, id_rubrik, blk) => {
    const k = D.konten[id_rubrik];
    openModal({
      title: '↻ Tulis ulang dengan AI',
      body: `<label>Apa yang ingin diperbaiki?<textarea id="tu-ins" rows="3" placeholder="mis. lebih singkat, tambah contoh sedekah, bahasa lebih sederhana"></textarea></label>
        <div class="tp-chips" style="margin-top:10px">${['Lebih singkat', 'Lebih sederhana untuk anak', 'Tambah contoh sehari-hari', 'Lebih ceria dan mengajak', 'Ganti ayat/hadits yang lebih tepat'].map(s => `<button class="chip" type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>`,
      onOpen: (md) => $$('[data-sug]', md.el).forEach(b => b.onclick = () => { $('#tu-ins', md.el).value = b.dataset.sug; }),
      buttons: [{ label: 'Batal' }, { label: '✨ Tulis Ulang', cls: 'btn-gold', onClick: async (md) => {
        const r = await API.call('aiTulisUlang', { id_konten: k.id_konten, instruksi: $('#tu-ins', md.el).value }, { loading: 'AI sedang menulis ulang...' });
        D.konten[id_rubrik] = r.data;
        const ta = $('textarea.isi', blk); ta.value = r.data.isi; autoTinggi(ta); ta.dispatchEvent(new Event('focus'));
        $('.saved', blk).textContent = '🤖 dari AI';
        if (r.data.perlu_cek_dalil === 'Y' && !$('.dalil-box', blk)) toast('Teks baru berisi ayat/hadits — jangan lupa dicek.', 'info');
        toast(r.message);
      } }]
    });
  };

  // ===== Sisipkan lembar kegiatan (digambar otomatis di pratinjau & PDF) =====
  const TEMPLATE_KEG = [
    ['🍎 Benda untuk dihitung', 'Hitung apelnya!\n[benda: 🍎×5]'],
    ['➕ Penjumlahan bergambar', 'Ayo hitung semuanya!\n[benda: 🍎×3 + 🍎×2 = ?]'],
    ['⚖️ Bandingkan banyak benda', 'Mana yang lebih banyak? Lingkari!\n[benda: 🍬×4 vs 🍬×7]'],
    ['✏️ Angka untuk ditebalkan', 'Tebalkan angkanya!\n[tebalkan: 1 2 3 4 5]'],
    ['⭕ Deretan angka dilingkari', 'Lingkari semua angka 5!\n[deret: 3 5 1 5 8 5]'],
    ['🔗 Menjodohkan', 'Tarik garis dari benda ke angka yang pas!\n[jodohkan: 🍎×3=3; 🍌×5=5; ⚽×2=2]'],
    ['🎨 Bentuk untuk diwarnai', 'Warnai 4 bintang saja!\n[warnai: bintang×6]'],
    ['📏 Garis bilangan', 'Isi angka yang hilang!\n[garis-bilangan: 0-10 | kosong 3,7]'],
    ['🔢 Kalimat matematika + kotak', 'Isi kotaknya!\n[kotak: 4 + 2 = □]'],
    ['📊 Tabel turus', 'Hitung dan catat dengan turus!\n[turus: 🍎 Apel, 🍌 Pisang, ⚽ Bola]']
  ];
  const sisipKegiatan = (ta) => {
    const md = openModal({
      title: '🧩 Sisipkan lembar kegiatan', wide: true,
      body: `<p class="muted small">Pilih jenis kegiatan. Teksnya disisipkan di posisi kursor dan bisa Bapak/Ibu ubah (benda, angka, jumlah). Di pratinjau & PDF akan tergambar otomatis.</p>
        <div class="preset-grid">${TEMPLATE_KEG.map((t, i) => `<button class="preset" data-t="${i}">${esc(t[0])}<small class="muted" style="display:block;font-weight:400">${esc(t[1].split('\n')[1])}</small></button>`).join('')}</div>`,
      buttons: [{ label: 'Tutup' }]
    });
    $$('[data-t]', md.el).forEach(b => b.onclick = () => {
      const t = TEMPLATE_KEG[Number(b.dataset.t)][1];
      const pos = ta.selectionStart ?? ta.value.length;
      const pre = ta.value.slice(0, pos), post = ta.value.slice(pos);
      ta.value = pre + (pre && !pre.endsWith('\n') ? '\n' : '') + t + '\n' + post;
      autoTinggi(ta); ta.focus(); ta.dispatchEvent(new Event('blur'));
      md.close(); toast('Kegiatan disisipkan. Ubah benda/angkanya sesuai kebutuhan.');
    });
  };

  // ===== Cari Ayat/Hadits: AI memilih, teks Arab & terjemahan diambil dari mushaf =====
  const buangDalilLama = (teks) => {
    const L = String(teks || '').split('\n');
    const arab = (t) => (t.match(/[\u0600-\u06FF]/g) || []).length > t.length * 0.4;
    const rujukan = (t) => /^\(?\s*(Q\.?\s?S\.|H\.?\s?R\.)[^)]*\)?\.?$/.test(t);
    const buang = new Set();
    L.forEach((l, i) => {
      const t = l.trim();
      if (!t) return;
      if (arab(t)) {
        buang.add(i);
        // terjemahan tepat di bawah teks Arab (sampai baris rujukan) ikut dibuang
        for (let j = i + 1; j < Math.min(L.length, i + 4); j++) {
          const u = L[j].trim(); if (!u) break;
          if (arab(u)) continue;
          buang.add(j);
          if (/(Q\.?\s?S\.|H\.?\s?R\.)/.test(u)) break;
        }
      }
      if (/^(allah\s+(swt\.?\s*)?berfirman|rasulullah|nabi\s+muhammad.*bersabda|maksudnya\s*:)/i.test(t) || rujukan(t)) buang.add(i);
      if (/^["“”'(]/.test(t) && /(Q\.?\s?S\.|H\.?\s?R\.)/.test(t)) buang.add(i);
    });
    return L.filter((_, i) => !buang.has(i)).join('\n').replace(/^\s+/, '').replace(/\n{3,}/g, '\n\n');
  };

  const cariDalil = (D, id_rubrik, blk, bab, id_bab) => {
    let kandidat = [];
    const kartu = (k, i) => `
      <div class="dl-card ${k.terverifikasi ? 'ok' : 'cek'}">
        <div class="dl-top">
          <span class="dl-jenis">${k.jenis === 'hadits' ? '📜 Hadits' : '📖 Ayat Al-Qur\'an'}</span>
          <b>${esc(k.rujukan)}</b>
          ${k.terverifikasi ? '<span class="dl-badge ok">✅ Teks dari mushaf</span>' : '<span class="dl-badge cek">⚠ Wajib dicek</span>'}
          ${k.terpakai ? '<span class="dl-badge">sudah dipakai</span>' : ''}
        </div>
        <p class="dl-arab" dir="rtl">${esc(k.arab)}</p>
        <p class="dl-arti">"${esc(k.terjemahan)}"</p>
        ${k.maksud_anak ? `<p class="dl-maksud">🧒 Maksudnya: ${esc(k.maksud_anak)}</p>` : ''}
        ${k.kaitan ? `<p class="muted tiny">💡 ${esc(k.kaitan)}${k.derajat ? ' · Derajat: ' + esc(k.derajat) : ''}</p>` : ''}
        <div class="card-actions" style="margin:6px 0 0">
          ${k.tautan ? `<a class="btn btn-ghost btn-sm" href="${esc(k.tautan)}" target="_blank" rel="noopener">${k.jenis === 'hadits' ? '🔍 Cek di Google' : '🔍 Buka di Quran.com'}</a>` : ''}
          <button class="btn btn-gold btn-sm" data-pakai="${i}">✓ Pakai ini</button>
        </div>
      </div>`;
    openModal({
      title: '🔎 Cari Ayat / Hadits untuk bab ini', wide: true,
      body: `<p class="muted small">AI memilih dalil yang sesuai tema bab. Untuk ayat, <b>teks Arab dan terjemahan Kemenag diambil langsung dari mushaf</b> (bukan ditulis AI). Hadits tetap wajib Bapak/Ibu cek.</p>
        <div class="form-grid">
          <label>Jenis<select id="dl-jenis"><option value="semua">Ayat & Hadits</option><option value="ayat">Ayat Al-Qur'an saja</option><option value="hadits">Hadits saja</option></select></label>
          <label>Tema / kata kunci <small class="muted">(opsional)</small><input id="dl-tema" placeholder="mis. bilangan, menghitung nikmat, sedekah"></label>
        </div>
        <div class="card-actions" style="margin:10px 0"><button class="btn btn-gold" id="dl-cari">🔎 Cari Dalil</button></div>
        <div id="dl-hasil"></div>`,
      onOpen: (md) => {
        const hasil = $('#dl-hasil', md.el);
        $('#dl-cari', md.el).onclick = async () => {
          hasil.innerHTML = loadingCard('AI mencari dalil & mengambil teks mushaf... (±15–30 detik)');
          try {
            const r = await API.call('aiCariDalil', { id_bab, jenis: $('#dl-jenis', md.el).value, tema: $('#dl-tema', md.el).value });
            kandidat = r.data.kandidat;
            hasil.innerHTML = kandidat.map(kartu).join('') + `<p class="muted tiny" style="margin-top:8px">Tidak cocok? Ubah tema lalu klik <b>Cari Dalil</b> lagi — hasilnya akan berbeda.</p>`;
            $$('[data-pakai]', hasil).forEach(b => b.onclick = async () => {
              const k = kandidat[Number(b.dataset.pakai)];
              const ta = $('textarea.isi', blk);
              const sisa = buangDalilLama(ta.value);
              ta.value = k.teks + (sisa.trim() ? '\n\n' + sisa : '');
              autoTinggi(ta);
              ta.dispatchEvent(new Event('blur'));
              setTimeout(async () => {
                try {
                  const kk = D.konten[id_rubrik];
                  if (kk) { const r2 = await API.call('cekDalil', { id_konten: kk.id_konten, ok: false }); D.konten[id_rubrik] = r2.data; }
                  if (!$('.dalil-box', blk)) $('textarea.isi', blk).insertAdjacentHTML('beforebegin', `<div class="warn-box dalil-box">⚠ Dalil baru dipasang: ${esc(k.rujukan)}. Periksa dulu, lalu klik <b>✓ Sudah saya cek</b> di sini. <button class="btn btn-gold btn-sm" data-dalil2>✓ Sudah saya cek</button></div>`);
                  $('.ok-box', blk)?.remove();
                  $('[data-dalil2]', blk)?.addEventListener('click', async () => {
                    const r3 = await API.call('cekDalil', { id_konten: D.konten[id_rubrik].id_konten, ok: true });
                    D.konten[id_rubrik] = r3.data; $('.dalil-box', blk).outerHTML = `<div class="ok-box small">✅ Ayat/hadits sudah dicek</div>`; toast(r3.message);
                  });
                } catch (e) { }
              }, 1500);
              toast(`Dipasang: ${k.rujukan}. Teks lama diganti, penjelasan di bawahnya tetap.`);
              md.close();
            });
          } catch (err) { hasil.innerHTML = `<div class="warn-box">${esc(err.message)}</div>`; }
        };
      },
      buttons: [{ label: 'Tutup' }]
    });
  };

  // ===== Editor soal (di rubrik Uji Kemampuan) =====
  const editorSoal = (blk, D, id_bab) => {
    let soal = D.soal.map(s => ({ ...s, opsi: s.opsi || [] }));
    const box = document.createElement('div');
    box.className = 'soal-box';
    blk.appendChild(box);
    const draw = () => {
      box.innerHTML = `
        <div class="card-head"><b>📝 Soal (${soal.length})</b><div class="card-actions" style="margin:0">
          <button class="btn btn-ghost btn-sm" data-add>＋ Soal</button><button class="btn btn-gold btn-sm" data-save>💾 Simpan Soal</button></div></div>
        ${soal.map((s, i) => `
          <div class="soal-item" data-i="${i}">
            <div class="soal-top"><b>${i + 1}.</b>
              <select class="s-tipe sel-sm">${['PG', 'isian', 'uraian'].map(t => `<option ${s.tipe === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
              <button class="icon-btn sm" data-del="${i}">✕</button></div>
            <textarea class="s-tanya" rows="2" placeholder="Pertanyaan">${esc(s.pertanyaan)}</textarea>
            <textarea class="s-opsi ${s.tipe === 'PG' ? '' : 'hidden'}" rows="3" placeholder="Pilihan jawaban, satu per baris">${esc((s.opsi || []).join('\n'))}</textarea>
            <div class="form-grid"><label>Kunci<input class="s-kunci" value="${esc(s.kunci)}"></label><label>Pembahasan (Buku Guru)<input class="s-bahas" value="${esc(s.pembahasan)}"></label></div>
          </div>`).join('') || '<p class="muted small">Belum ada soal.</p>'}`;
      const sync = () => $$('.soal-item', box).forEach(it => {
        const s = soal[Number(it.dataset.i)];
        s.tipe = $('.s-tipe', it).value; s.pertanyaan = $('.s-tanya', it).value;
        s.opsi = $('.s-opsi', it).value.split('\n').map(x => x.trim()).filter(Boolean);
        s.kunci = $('.s-kunci', it).value; s.pembahasan = $('.s-bahas', it).value;
      });
      $$('.s-tipe', box).forEach(sel => sel.onchange = () => { sync(); draw(); });
      $$('[data-del]', box).forEach(b => b.onclick = () => { sync(); soal.splice(Number(b.dataset.del), 1); draw(); });
      $('[data-add]', box).onclick = () => { sync(); soal.push({ tipe: 'PG', pertanyaan: '', opsi: [], kunci: '', pembahasan: '' }); draw(); };
      $('[data-save]', box).onclick = async () => {
        sync();
        try { const r = await API.call('saveSoalBatch', { id_bab, soal }, { loading: 'Menyimpan soal...' }); D.soal = r.data.soal; soal = D.soal.map(s => ({ ...s })); toast(r.message); draw(); }
        catch (err) { toast(err.message, 'error'); }
      };
    };
    draw();
  };

  // ===== Bagian awal & akhir =====
  const drawBagian = async () => {
    main.innerHTML = loadingCard('Memuat bagian buku...');
    let G;
    try { G = (await API.call('getBagianBuku', { id_buku: id })).data; } catch (err) { main.innerHTML = `<div class="glass card empty"><p>⚠️ ${esc(err.message)}</p></div>`; return; }
    if (pilih !== 'bagian') return;
    main.innerHTML = `
      <div id="idt-card"></div>
      <div class="glass card"><div class="card-head"><h3>📄 Bagian Awal & Akhir Buku</h3></div>
        <p class="muted small">Bagian <b>otomatis</b> (sampul, petunjuk, daftar isi, daftar CP & TP) dibuat sendiri saat cetak. Bagian lain diisi di bawah — dengan AI atau manual. Bagian yang kosong tidak ikut dicetak.</p></div>
      ${G.bagian.map(g => g.sumber === 'otomatis'
        ? `<div class="glass card auto-part"><b>${esc(g.nama_bagian)}</b> <span class="chip chip-sm">${esc(g.posisi)}</span> <span class="muted small">— otomatis saat cetak</span></div>`
        : `<div class="glass card rubrik-block" data-bg="${esc(g.id_bagian)}">
            <div class="card-head"><div><b>${esc(g.nama_bagian)}</b> <span class="chip chip-sm">${esc(g.posisi)}</span></div>
              <div class="card-actions" style="margin:0"><span class="saved"></span>
                ${g.sumber === 'AI' ? `<button class="btn btn-gold btn-sm" data-ai-bg>✨ Tulis dengan AI</button>` : ''}
                ${/pustaka/i.test(g.nama_bagian) ? `<button class="btn btn-ghost btn-sm" data-tpl-pustaka>📚 Isi template</button>` : ''}
                ${/profil/i.test(g.nama_bagian) ? `<span class="muted small">Boleh kosong — otomatis dari kartu Tim Penyusun di atas</span>` : ''}</div></div>
            ${G.konten[g.id_bagian]?.perlu_cek_dalil === 'Y' ? `<div class="warn-box dalil-box">⚠ Berisi ayat/hadits dari AI — periksa dulu. <button class="btn btn-gold btn-sm" data-dalil>✓ Sudah saya cek</button></div>` : ''}
            <textarea class="isi" placeholder="${g.sumber === 'manual' ? 'Isi manual, mis. daftar pustaka / profil penulis' : 'Kosong — klik Tulis dengan AI'}">${esc(G.konten[g.id_bagian]?.isi || '')}</textarea>
          </div>`).join('')}`;

    $$('[data-bg]', main).forEach(blk => {
      const idb = blk.dataset.bg;
      const ta = $('textarea.isi', blk), ind = $('.saved', blk);
      autoTinggi(ta);
      let terakhir = ta.value;
      ta.oninput = () => { autoTinggi(ta); ind.textContent = '● belum disimpan'; ind.className = 'saved dirty'; };
      ta.onblur = async () => {
        if (ta.value === terakhir) return;
        try {
          const k = G.konten[idb];
          const r = await API.call('saveKonten', k ? { id_konten: k.id_konten, isi: ta.value } : { id_bab: id, id_rubrik: idb, tipe: 'bagian', isi: ta.value });
          G.konten[idb] = r.data; terakhir = ta.value; ind.textContent = '✓ tersimpan'; ind.className = 'saved ok';
        } catch (err) { toast(err.message, 'error'); }
      };
      $('[data-ai-bg]', blk)?.addEventListener('click', async () => {
        if (ta.value.trim() && !(await confirmDialog('Ganti isi bagian ini dengan tulisan AI?', 'Ya, ganti', false))) return;
        try {
          const r = await API.call('aiBagian', { id_buku: id, id_bagian: idb }, { loading: 'AI sedang menulis...' });
          toast(r.message); drawBagian();
        } catch (err) { toast(err.message, 'error'); }
      });
      $('[data-dalil]', blk)?.addEventListener('click', async () => {
        try { const r = await API.call('cekDalil', { id_konten: G.konten[idb].id_konten, ok: true }); G.konten[idb] = r.data; $('.dalil-box', blk).remove(); toast(r.message); }
        catch (err) { toast(err.message, 'error'); }
      });
      $('[data-tpl-pustaka]', blk)?.addEventListener('click', async () => {
        if (ta.value.trim() && !(await confirmDialog('Tambahkan template di bawah isi yang sudah ada?', 'Ya, tambahkan', false))) return;
        const agama = /agama|pai|fiqih|imanadabi|qur/i.test(B.mapel.nama_mapel);
        const tpl = [
          'Al-Qur\'an dan Terjemahannya. Jakarta: Kementerian Agama Republik Indonesia.',
          'Badan Standar, Kurikulum, dan Asesmen Pendidikan. (2025). Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah. Jakarta: Kementerian Pendidikan Dasar dan Menengah.',
          ...(agama ? ['Keputusan Kepala BKPDM Nomor 020 Tahun 2026 tentang Perubahan atas Keputusan Kepala BSKAP Nomor 046/H/KR/2025 (Capaian Pembelajaran Pendidikan Agama dan Budi Pekerti).'] : []),
          '(Tambahkan buku, kitab, atau situs lain yang Bapak pakai — format: Nama Penulis. (Tahun). Judul. Kota: Penerbit.)'
        ].join('\n\n');
        ta.value = (ta.value.trim() ? ta.value.trim() + '\n\n' : '') + tpl; autoTinggi(ta); ta.focus(); ta.blur();
      });
    });
    formIdentitas();
  };

  // ===== Identitas buku & tim penyusun =====
  const formIdentitas = async () => {
    const box = $('#idt-card', main);
    if (!box) return;
    box.innerHTML = `<div class="glass card"><div class="spinner sm"></div></div>`;
    let I;
    try { I = (await API.call('getIdentitas', { id_buku: id })).data; } catch (err) { box.innerHTML = ''; toast(err.message, 'error'); return; }
    let profil = I.profil.map(p => ({ ...p }));
    const PERAN = ['Penulis', 'Editor', 'Penelaah', 'Ilustrator', 'Desainer', 'Pembimbing'];
    const draw = () => {
      box.innerHTML = `
      <details class="glass card idt" ${I.penulis ? '' : 'open'}>
        <summary><h3 class="inline-h">📇 Identitas Buku & Tim Penyusun</h3> <span class="muted small">— dicetak di halaman balik sampul & halaman profil</span></summary>
        <div class="form-grid" style="margin-top:12px">
          <label>Penulis<input name="penulis" value="${esc(I.penulis)}" placeholder="mis. Dede, S.Pd.I."></label>
          <label>Editor<input name="editor" value="${esc(I.editor)}"></label>
          <label>Penelaah / Reviewer<input name="penelaah" value="${esc(I.penelaah)}"></label>
          <label>Ilustrator<input name="ilustrator" value="${esc(I.ilustrator)}" placeholder="mis. Tim Ilustrasi (dibantu AI)"></label>
          <label class="span2">Desain sampul & tata letak<input name="desain" value="${esc(I.desain)}"></label>
          <label>Penerbit<input name="penerbit" value="${esc(I.penerbit)}"></label>
          <label>Kota<input name="kota" value="${esc(I.kota)}" placeholder="mis. Bandung"></label>
          <label class="span2">Alamat & kontak<input name="alamat" value="${esc(I.alamat)}" placeholder="alamat sekolah, telepon/WA, email"></label>
          <label>Tahun terbit<input name="tahun" value="${esc(I.tahun)}"></label>
          <label>Cetakan / edisi<input name="cetakan" value="${esc(I.cetakan)}"></label>
          <label class="span2">ISBN <small class="muted">(opsional, kosongkan bila belum ada)</small><input name="isbn" value="${esc(I.isbn)}"></label>
          <label class="span2">Pernyataan hak cipta<textarea name="hak_cipta" rows="2">${esc(I.hak_cipta)}</textarea></label>
        </div>
        <div class="card-head" style="margin-top:14px"><b>👥 Profil Tim Penyusun</b><button class="btn btn-ghost btn-sm" data-add-pr>＋ Tambah orang</button></div>
        <div class="pr-list">${profil.map((p, i) => `
          <div class="pr-item" data-i="${i}">
            <div class="pr-foto">${p.url_foto ? `<img src="${esc(p.url_foto)}">` : '👤'}<button class="btn btn-ghost btn-sm" data-foto="${i}">📷 Foto</button></div>
            <div class="grow form-grid">
              <label>Nama lengkap & gelar<input class="pr-nama" value="${esc(p.nama)}"></label>
              <label>Peran<select class="pr-peran">${PERAN.map(r => `<option ${p.peran === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
              <label class="span2">Riwayat singkat<textarea class="pr-bio" rows="3" placeholder="pendidikan, pengalaman mengajar, jabatan, karya, motto">${esc(p.bio)}</textarea></label>
            </div>
            <button class="icon-btn sm" data-del-pr="${i}">✕</button>
          </div>`).join('') || '<p class="muted small">Belum ada. Klik ＋ Tambah orang.</p>'}</div>
        <div class="card-actions end"><button class="btn btn-gold" data-save-idt>💾 Simpan Identitas</button></div>
      </details>`;
      const sync = () => {
        $$('.idt [name]', box).forEach(el => { I[el.name] = el.value; });
        $$('.pr-item', box).forEach(it => { const p = profil[Number(it.dataset.i)]; p.nama = $('.pr-nama', it).value; p.peran = $('.pr-peran', it).value; p.bio = $('.pr-bio', it).value; });
      };
      $('[data-add-pr]', box).onclick = () => { sync(); profil.push({ nama: '', peran: profil.length ? 'Editor' : 'Penulis', bio: '', foto: '' }); draw(); box.querySelector('details').open = true; };
      $$('[data-del-pr]', box).forEach(b => b.onclick = () => { sync(); profil.splice(Number(b.dataset.delPr), 1); draw(); box.querySelector('details').open = true; });
      $$('[data-foto]', box).forEach(b => b.onclick = async () => {
        sync();
        const f = await pilihFile(); if (!f) return;
        const p = profil[Number(b.dataset.foto)];
        try { const g = await perkecilGambar(f, 700); const r = await API.call('uploadFotoProfil', { nama: p.nama, ...g }, { loading: 'Mengunggah foto...' }); p.foto = r.data.fileId; p.url_foto = r.data.url; draw(); box.querySelector('details').open = true; toast('Foto terpasang. Jangan lupa klik Simpan Identitas.'); }
        catch (err) { toast(err.message, 'error'); }
      });
      $('[data-save-idt]', box).onclick = async () => {
        sync();
        try { const r = await API.call('saveIdentitas', { id_buku: id, data: { ...I, profil } }, { loading: 'Menyimpan...' }); I = r.data; profil = I.profil.map(p => ({ ...p })); toast(r.message); draw(); }
        catch (err) { toast(err.message, 'error'); }
      };
    };
    draw();
  };

  drawSide();
  drawMain();
};

// ============================================
// CETAK & EKSPOR
// ============================================
Pages.cetak = async (el) => {
  const id = hashParam('id');
  el.innerHTML = loadingCard();
  const list = (await API.call('listBuku')).data;
  if (!list.length) { el.innerHTML = `<div class="glass card empty"><div class="empty-ic">🖨️</div><h3>Belum ada buku</h3><a class="btn btn-gold" href="#/buku">＋ Buat buku</a></div>`; return; }
  const idAktif = id && list.find(b => b.id_buku === id) ? id : list[0].id_buku;
  if (!id) history.replaceState(null, '', `#/cetak?id=${idAktif}`);

  el.innerHTML = `
    <div class="glass card toolbar-card">
      <label class="inline">Buku <select id="ct-buku">${list.map(b => `<option value="${esc(b.id_buku)}" ${b.id_buku === idAktif ? 'selected' : ''}>${esc(b.judul)} — Kelas ${esc(b.kelas)}</option>`).join('')}</select></label>
    </div>
    <div id="ct-body">${loadingCard('Memeriksa kesiapan buku...')}</div>`;
  $('#ct-buku', el).onchange = e => go('cetak', { id: e.target.value });

  let C;
  try { C = (await API.call('cekCetak', { id_buku: idAktif })).data; }
  catch (err) { $('#ct-body', el).innerHTML = `<div class="glass card empty"><p>⚠️ ${esc(err.message)}</p></div>`; return; }
  const b = C.buku;
  const final = b.status === 'Final' || b.status === 'Dicetak';
  const item = (ok, teks, href) => `<li class="${ok ? 'done' : ''}"><a href="${href || '#/editor?id=' + esc(b.id_buku)}"><span>${ok ? '✅' : '⚠️'}</span>${teks}</a></li>`;

  $('#ct-body', el).innerHTML = `
    <div class="grid two">
      <div class="glass card">
        <div class="card-head"><h3>Kesiapan Buku</h3><span class="cell ${STATUS_BUKU_CLS[b.status] || ''}">${esc(b.status)}</span></div>
        <ul class="checklist">
          ${item(C.jumlahBab > 0, `${C.jumlahBab} bab dalam outline`)}
          ${item(!C.belumTercakup.length, C.belumTercakup.length ? `TP belum tercakup: ${esc(C.belumTercakup.join(', '))}` : 'Semua TP tercakup')}
          ${item(!C.babKosong.length, C.babKosong.length ? `${C.babKosong.length} bab masih kosong` : 'Semua bab sudah berisi')}
          ${item(!C.babBelumDiedit.length, C.babBelumDiedit.length ? `${C.babBelumDiedit.length} bab belum berstatus Diedit/Final` : 'Semua bab sudah diperiksa')}
          ${item(!C.dalilBelum, C.dalilBelum ? `${C.dalilBelum} ayat/hadits belum dicek` : 'Semua ayat/hadits sudah dicek')}
          ${item(!C.bagianKosong.length, C.bagianKosong.length ? `Bagian kosong (tidak ikut dicetak): ${esc(C.bagianKosong.join(', '))}` : 'Bagian awal & akhir lengkap', '#/editor?id=' + esc(b.id_buku) + '&bab=bagian')}
        </ul>
        <div class="card-actions">
          ${final ? `<span class="ok-box small">✅ Buku sudah FINAL</span>` : `<button class="btn btn-ghost" id="ct-final">🏁 Tandai Final</button>`}
        </div>
        <p class="muted small">Buku boleh dicetak kapan saja. Sebelum Final, file diberi tanda <b>(DRAF)</b>.</p>
      </div>

      <div class="glass card">
        <div class="card-head"><h3>🖨️ Cetak Buku</h3></div>
        <div class="form-grid">
          <label class="check span2"><input type="radio" name="versi" value="siswa" checked> <b>Buku Siswa</b> — tanpa kunci jawaban</label>
          <label class="check span2"><input type="radio" name="versi" value="guru"> <b>Buku Guru</b> — dengan kunci & pembahasan</label>
          <label class="check span2"><input type="checkbox" id="ct-email" checked> Kirim ke email ${esc(State.boot.pengaturan.EMAIL_TUJUAN || '')} <small class="muted">(sisa kuota hari ini: ${esc(C.sisaEmail)})</small></label>
        </div>
        <p class="muted small">Ukuran ${esc(b.lebar_cm)} × ${esc(b.tinggi_cm)} cm · huruf ${esc(b.font_isi)} ${esc(b.ukuran_font)} pt. Proses ±1–3 menit.</p>
        <div class="card-actions end">
          <a class="btn btn-ghost" href="#/pratinjau?id=${esc(b.id_buku)}">📖 Pratinjau & PDF cantik</a>
          <button class="btn btn-gold" id="ct-go">🖨️ Cetak PDF + Word</button></div>
        <p class="muted small">💡 <b>PDF paling rapi</b> (berwarna, bergambar, sama persis dengan pratinjau): buka <b>Pratinjau</b> → <b>Simpan sebagai PDF</b>. Tombol di atas membuat <b>Word & Google Docs</b> yang bisa diedit.</p>
        <div id="ct-hasil"></div>
      </div>
    </div>`;

  $('#ct-final', el)?.addEventListener('click', async () => {
    try { const r = await API.call('setFinalBuku', { id_buku: b.id_buku }, { loading: 'Memeriksa...' }); toast(r.message); Pages.cetak(el); }
    catch (err) { toast(err.message, 'error'); }
  });
  $('#ct-go', el).onclick = async () => {
    const versi = $('[name=versi]:checked', el).value;
    try {
      const r = await API.call('cetakBuku', { id_buku: b.id_buku, versi, email: $('#ct-email', el).checked }, { loading: 'Menyusun buku... (±1–3 menit, jangan tutup halaman)' });
      const h = r.data;
      $('#ct-hasil', el).innerHTML = `
        <div class="ok-box"><b>✅ ${esc(h.namaFile)}</b><br>${esc(r.message)}</div>
        <div class="link-row">
          <a class="btn btn-gold btn-sm" href="${esc(h.pdfUrl)}" target="_blank" rel="noopener">📄 Buka PDF</a>
          <a class="btn btn-ghost btn-sm" href="${esc(h.docxUrl)}" target="_blank" rel="noopener">📝 Word</a>
          <a class="btn btn-ghost btn-sm" href="${esc(h.gdocUrl)}" target="_blank" rel="noopener">✏️ Google Docs</a>
          <a class="btn btn-ghost btn-sm" href="${esc(h.folderUrl)}" target="_blank" rel="noopener">📁 Folder</a>
        </div>`;
      toast(r.message);
    } catch (err) { toast(err.message, 'error'); }
  };
};
