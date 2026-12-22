// ============================================
// HALAMAN-HALAMAN (Tahap 1)
// ============================================

// ---------- Halaman "segera hadir" untuk menu tahap berikutnya ----------
Pages.segera = (el, menu) => {
  el.innerHTML = `
    <div class="glass card empty">
      <div class="empty-ic">${menu.icon || '🔒'}</div>
      <h3>${esc(menu.label)}</h3>
      <p class="muted">Menu ini menyusul setelah buku pertama selesai. Untuk sekarang, gunakan <b>Daftar Buku → Editor → Cetak</b>.</p>
      <a href="#/dashboard" class="btn btn-ghost">← Kembali ke Dashboard</a>
    </div>`;
};

// ============================================
// DASHBOARD
// ============================================
Pages.dashboard = async (el) => {
  await App.muatBoot(true);
  const b = State.boot;
  const fokus = Number(b.pengaturan.KELAS_FOKUS || 1);
  const mapel = mapelAktif();
  const totalCP = Object.values(b.stat).reduce((s, x) => s + x.cp, 0);
  const tpFokus = mapel.reduce((s, m) => s + (b.stat[m.id_mapel]?.tp[fokus] || 0), 0);
  const bukuSelesai = b.buku.filter(x => ['Final', 'Dicetak'].includes(x.status)).length;
  const totalTarget = mapel.length * 6;

  const statusBuku = (idm, k) => b.buku.find(x => x.id_mapel === idm && Number(x.kelas) === k);
  const STATUS_CLS = { 'Baru': 's-none', 'Outline': 's-outline', 'Draf AI': 's-draf', 'Diedit': 's-edit', 'Final': 's-final', 'Dicetak': 's-cetak' };

  const langkah = [
    { ok: b.geminiSiap, t: 'Isi API key Gemini', href: '#/pengaturan' },
    { ok: mapel.every(m => (b.stat[m.id_mapel]?.cp || 0) > 0), t: `Lengkapi CP untuk ${mapel.length} mapel aktif`, href: '#/cptp' },
    { ok: mapel.every(m => (b.stat[m.id_mapel]?.tp[fokus] || 0) > 0), t: `Susun TP kelas ${fokus} untuk semua mapel aktif`, href: '#/cptp' },
    { ok: b.buku.length > 0, t: 'Buat buku pertama di Daftar Buku', href: '#/buku' }
  ];

  el.innerHTML = `
    <div class="grid stats">
      <div class="glass stat"><span class="stat-ic">📘</span><div><b>${mapel.length}</b><small>Mapel aktif</small></div></div>
      <div class="glass stat"><span class="stat-ic">🎯</span><div><b>${totalCP}</b><small>Total CP</small></div></div>
      <div class="glass stat"><span class="stat-ic">🧭</span><div><b>${tpFokus}</b><small>TP kelas ${fokus}</small></div></div>
      <div class="glass stat"><span class="stat-ic">📚</span><div><b>${bukuSelesai}/${totalTarget}</b><small>Buku selesai</small></div></div>
    </div>

    <div class="grid two">
      <div class="glass card">
        <div class="card-head"><h3>Papan Progres Buku</h3><span class="chip chip-gold">Fokus: Kelas ${fokus}</span></div>
        <div class="table-wrap">
          <table class="matrix">
            <thead><tr><th>Mapel</th>${[1, 2, 3, 4, 5, 6].map(k => `<th class="${k === fokus ? 'fokus' : ''}">Kls ${k}</th>`).join('')}</tr></thead>
            <tbody>
              ${mapel.map(m => `<tr>
                <td><span class="dot" style="background:${esc(m.warna_tema)}"></span>${esc(m.nama_mapel)}</td>
                ${[1, 2, 3, 4, 5, 6].map(k => {
                  const bk = statusBuku(m.id_mapel, k);
                  const blmMulai = k < Number(m.kelas_mulai || 1);
                  const label = blmMulai ? '—' : (bk ? bk.status : 'Belum');
                  const sel = `<span class="cell ${bk ? STATUS_CLS[bk.status] || '' : 's-none'}">${esc(label)}</span>`;
                  return `<td class="${k === fokus ? 'fokus' : ''}">${bk ? `<a href="#/editor?id=${esc(bk.id_buku)}" title="Buka editor">${sel}</a>` : sel}</td>`;
                }).join('')}
              </tr>`).join('') || `<tr><td colspan="7" class="muted">Belum ada mapel aktif.</td></tr>`}
            </tbody>
          </table>
        </div>
        <div class="legend">
          <span class="cell s-none">Belum</span><span class="cell s-outline">Outline</span><span class="cell s-draf">Draf AI</span>
          <span class="cell s-edit">Diedit</span><span class="cell s-final">Final</span><span class="cell s-cetak">Dicetak</span>
        </div>
      </div>

      <div class="col">
        <div class="glass card">
          <div class="card-head"><h3>Langkah Berikutnya</h3></div>
          <div class="ring-wrap">
            <div class="ring" style="--p:${Math.round(langkah.filter(l => l.ok).length / langkah.length * 100)}"><span>${langkah.filter(l => l.ok).length}</span></div>
            <div><b>Langkah ${Math.min(langkah.filter(l => l.ok).length + 1, langkah.length)} dari ${langkah.length}</b><span class="muted small">Persiapan sebelum menyusun buku</span></div>
          </div>
          <ul class="checklist">
            ${langkah.map(l => `<li class="${l.ok ? 'done' : ''}"><a href="${l.href}"><span>${l.ok ? '✅' : '⬜'}</span>${esc(l.t)}</a></li>`).join('')}
          </ul>
        </div>
        <div class="glass card">
          <div class="card-head"><h3>Kesiapan TP Kelas ${fokus}</h3></div>
          ${mapel.map(m => {
            const n = b.stat[m.id_mapel]?.tp[fokus] || 0;
            return `<div class="bar-row"><span>${esc(m.singkatan)}</span><div class="bar"><i style="width:${Math.min(100, n * 10)}%;background:${esc(m.warna_tema)}"></i></div><b>${n}</b></div>`;
          }).join('')}
          <p class="muted small">Jumlah TP per mapel. Satu bab biasanya mencakup 1–3 TP.</p>
        </div>
      </div>
    </div>`;
};

// ============================================
// MATA PELAJARAN
// ============================================
Pages.mapel = async (el) => {
  const draw = () => {
    const list = [...State.boot.mapel].sort((a, b) => Number(a.urutan) - Number(b.urutan));
    el.innerHTML = `
      <div class="toolbar"><p class="muted">Mapel nonaktif tidak muncul di dashboard dan penyusunan buku. Bisa diaktifkan kapan saja.</p>
        <button class="btn btn-gold" id="add-mapel">＋ Tambah Mapel</button></div>
      <div class="grid cards">
        ${list.map(m => `
          <div class="glass card mapel-card ${isTrue(m.aktif) ? '' : 'nonaktif'}" style="--c:${esc(m.warna_tema)}">
            <div class="mapel-top">
              <span class="mapel-badge">${esc(m.singkatan)}</span>
              <label class="switch" title="Aktif/nonaktif"><input type="checkbox" data-toggle="${esc(m.id_mapel)}" ${isTrue(m.aktif) ? 'checked' : ''}><i></i></label>
            </div>
            <h3>${esc(m.nama_mapel)}</h3>
            <p class="muted small">Mulai kelas ${esc(m.kelas_mulai || 1)} · CP: ${State.boot.stat[m.id_mapel]?.cp || 0}</p>
            <p class="small"><b>Fokus:</b> ${esc(m.fokus_kegiatan || '-')}</p>
            <p class="small"><b>Integrasi:</b> ${esc(m.contoh_integrasi || '-')}</p>
            ${m.pedoman_khusus ? `<p class="small"><b>Pedoman:</b> ${esc(m.pedoman_khusus)}</p>` : ''}
            <div class="card-actions">
              <button class="btn btn-ghost btn-sm" data-edit="${esc(m.id_mapel)}">✎ Edit</button>
              <button class="btn btn-ghost btn-sm danger-text" data-del="${esc(m.id_mapel)}">🗑 Hapus</button>
            </div>
          </div>`).join('')}
      </div>`;

    $('#add-mapel', el).onclick = () => formMapel();
    $$('[data-edit]', el).forEach(b => b.onclick = () => formMapel(cariMapel(b.dataset.edit)));
    $$('[data-del]', el).forEach(b => b.onclick = async () => {
      const m = cariMapel(b.dataset.del);
      if (!(await confirmDialog(`Hapus mapel "${m.nama_mapel}"?`))) return;
      try { const r = await API.call('deleteMapel', { id_mapel: m.id_mapel }, { loading: 'Menghapus...' }); State.boot.mapel = r.data; toast(r.message); draw(); }
      catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-toggle]', el).forEach(cb => cb.onchange = async () => {
      const m = cariMapel(cb.dataset.toggle);
      const lama = m.aktif;
      m.aktif = cb.checked ? 'TRUE' : 'FALSE'; // optimistic
      cb.closest('.mapel-card').classList.toggle('nonaktif', !cb.checked);
      try { const r = await API.call('saveMapel', { ...m, aktif: cb.checked }); State.boot.mapel = r.data; toast(`${m.nama_mapel} ${cb.checked ? 'diaktifkan' : 'dinonaktifkan'}.`); }
      catch (err) { m.aktif = lama; toast(err.message, 'error'); draw(); }
    });
  };

  const formMapel = (m = {}) => openModal({
    title: m.id_mapel ? 'Edit Mapel' : 'Tambah Mapel',
    body: `
      <div class="form-grid">
        <label class="span2">Nama mapel<input name="nama_mapel" value="${esc(m.nama_mapel)}" placeholder="mis. Bahasa Arab"></label>
        <label>Singkatan<input name="singkatan" value="${esc(m.singkatan)}" maxlength="5" placeholder="ARB"></label>
        <label>Warna tema<input name="warna_tema" type="color" value="${esc(m.warna_tema || '#2A9D8F')}"></label>
        <label>Mulai di kelas<select name="kelas_mulai">${[1, 2, 3, 4, 5, 6].map(k => `<option ${Number(m.kelas_mulai || 1) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label>Urutan tampil<input name="urutan" type="number" min="1" value="${esc(m.urutan || State.boot.mapel.length + 1)}"></label>
        <label class="span2">Fokus kegiatan<textarea name="fokus_kegiatan" rows="2">${esc(m.fokus_kegiatan)}</textarea></label>
        <label class="span2">Contoh integrasi khas<textarea name="contoh_integrasi" rows="2">${esc(m.contoh_integrasi)}</textarea></label>
        <label class="span2">Pedoman khusus untuk AI <small class="muted">(mis. rujukan kitab, gaya bahasa)</small><textarea name="pedoman_khusus" rows="3">${esc(m.pedoman_khusus)}</textarea></label>
        <label class="check span2"><input type="checkbox" name="aktif" ${m.id_mapel ? (isTrue(m.aktif) ? 'checked' : '') : 'checked'}> Mapel aktif</label>
      </div>`,
    buttons: [
      { label: 'Batal' },
      { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
        const d = formData(md.el);
        if (m.id_mapel) d.id_mapel = m.id_mapel;
        const r = await API.call('saveMapel', d, { loading: 'Menyimpan...' });
        State.boot.mapel = r.data; toast(r.message); draw();
      } }
    ]
  });

  draw();
};

// ============================================
// CP & TP
// ============================================
Pages.cptp = async (el) => {
  const daftar = [...mapelAktif(), ...State.boot.mapel.filter(m => !isTrue(m.aktif))];
  if (!daftar.length) { el.innerHTML = `<div class="glass card empty"><p>Belum ada mapel.</p></div>`; return; }
  if (!State.cpMapel || !cariMapel(State.cpMapel)) State.cpMapel = daftar[0].id_mapel;
  let data = { cp: [], tp: [] };

  el.innerHTML = `
    <div class="glass card toolbar-card">
      <label class="inline">Mapel
        <select id="sel-mapel">${daftar.map(m => `<option value="${esc(m.id_mapel)}" ${m.id_mapel === State.cpMapel ? 'selected' : ''}>${esc(m.nama_mapel)}${isTrue(m.aktif) ? '' : ' (nonaktif)'}</option>`).join('')}</select>
      </label>
      <div class="tabs" id="tabs-fase">
        ${['A', 'B', 'C'].map(f => `<button class="tab ${State.cpFase === f ? 'active' : ''}" data-fase="${f}">Fase ${f}<small>Kelas ${kelasFase(f).join('–')}</small></button>`).join('')}
      </div>
      <div class="toolbar-actions">
        <button class="btn btn-ghost" id="btn-add-cp">＋ CP Manual</button>
        <button class="btn btn-gold" id="btn-upload-cp">📄 Unggah PDF CP (AI)</button>
      </div>
    </div>
    <div id="cp-list"></div>`;

  const muat = async () => {
    $('#cp-list', el).innerHTML = `<div class="glass card empty"><div class="spinner sm"></div><p class="muted">Memuat CP...</p></div>`;
    try { const r = await API.call('listCP', { id_mapel: State.cpMapel }); data = r.data; draw(); }
    catch (err) { $('#cp-list', el).innerHTML = `<div class="glass card empty"><p>⚠️ ${esc(err.message)}</p></div>`; }
  };
  const terima = (r) => { data = r.data; toast(r.message); draw(); App.muatBoot(true).catch(() => { }); };

  const draw = () => {
    const f = State.cpFase;
    const cps = data.cp.filter(c => c.fase === f);
    const box = $('#cp-list', el);
    if (!cps.length) {
      box.innerHTML = `<div class="glass card empty"><div class="empty-ic">🎯</div>
        <h3>Belum ada CP Fase ${f}</h3>
        <p class="muted">Unggah dokumen CP resmi (PDF) agar dibaca AI, atau tambahkan CP secara manual.</p></div>`;
      return;
    }
    box.innerHTML = cps.map(c => `
      <div class="glass card cp-card">
        <div class="card-head">
          <div><span class="chip">Fase ${esc(c.fase)}</span> <h3 class="inline-h">${esc(c.elemen || 'Tanpa elemen')}</h3></div>
          <div class="card-actions">
            <button class="btn btn-ghost btn-sm" data-edit-cp="${esc(c.id_cp)}">✎</button>
            <button class="btn btn-ghost btn-sm danger-text" data-del-cp="${esc(c.id_cp)}">🗑</button>
          </div>
        </div>
        <p class="cp-text">${esc(c.deskripsi_cp)}</p>
        <p class="muted small">Sumber: ${esc(c.sumber_dokumen || '-')}</p>
        <div class="tp-grid">
          ${kelasFase(f).map(k => {
            const tps = data.tp.filter(t => t.id_cp === c.id_cp && Number(t.kelas) === k);
            return `<div class="tp-col">
              <div class="tp-head"><b>TP Kelas ${k}</b><span class="muted small">${tps.length} TP</span></div>
              <ol class="tp-list">
                ${tps.map(t => `<li><span class="tp-kode">${esc(t.kode_tp || '•')}</span><span class="tp-desk">${esc(t.deskripsi_tp)}</span>
                  <span class="tp-act"><button class="icon-btn sm" data-edit-tp="${esc(t.id_tp)}">✎</button><button class="icon-btn sm" data-del-tp="${esc(t.id_tp)}">✕</button></span></li>`).join('')
                  || `<li class="muted small">Belum ada TP.</li>`}
              </ol>
              <div class="tp-actions">
                <button class="btn btn-ghost btn-sm" data-add-tp="${esc(c.id_cp)}" data-kelas="${k}">＋ TP</button>
                <button class="btn btn-ghost btn-sm" data-paste-tp="${esc(c.id_cp)}" data-kelas="${k}">📋 Tempel Daftar TP</button>
                <button class="btn btn-gold btn-sm" data-ai-tp="${esc(c.id_cp)}" data-kelas="${k}">✨ Usulkan TP (AI)</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`).join('');

    $$('[data-edit-cp]', box).forEach(b => b.onclick = () => formCP(data.cp.find(c => c.id_cp === b.dataset.editCp)));
    $$('[data-del-cp]', box).forEach(b => b.onclick = async () => {
      if (!(await confirmDialog('Hapus CP ini beserta semua TP di dalamnya?'))) return;
      try { terima(await API.call('deleteCP', { id_cp: b.dataset.delCp }, { loading: 'Menghapus...' })); } catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-add-tp]', box).forEach(b => b.onclick = () => formTP({ id_cp: b.dataset.addTp, kelas: b.dataset.kelas }));
    $$('[data-edit-tp]', box).forEach(b => b.onclick = () => formTP(data.tp.find(t => t.id_tp === b.dataset.editTp)));
    $$('[data-del-tp]', box).forEach(b => b.onclick = async () => {
      if (!(await confirmDialog('Hapus TP ini?'))) return;
      try { terima(await API.call('deleteTP', { id_tp: b.dataset.delTp }, { loading: 'Menghapus...' })); } catch (err) { toast(err.message, 'error'); }
    });
    $$('[data-ai-tp]', box).forEach(b => b.onclick = () => aiTP(b.dataset.aiTp, b.dataset.kelas));
    $$('[data-paste-tp]', box).forEach(b => b.onclick = () => tempelTP(b.dataset.pasteTp, b.dataset.kelas));
  };

  // ----- Tempel banyak TP sekaligus (satu baris = satu TP) -----
  const parseTP = (teks) => teks.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(baris => {
    const m = baris.match(/^([A-Za-z]{2,6}\.\d+\.\d+)\s*[|\t:–—-]?\s*(.+)$/);
    return m ? { kode_tp: m[1].toUpperCase(), deskripsi_tp: m[2].trim() } : { kode_tp: '', deskripsi_tp: baris.replace(/^\d+[.)]\s*/, '') };
  });
  const tempelTP = (id_cp, kelas) => {
    const cp = data.cp.find(c => c.id_cp === id_cp);
    openModal({
      title: `📋 Tempel Daftar TP Kelas ${kelas} — ${cp?.elemen || ''}`, wide: true,
      body: `
        <p class="muted small">Satu baris = satu TP. Format: <b>KODE | deskripsi</b>, misalnya<br><code>MTK.1.1 | Membilang benda dan menuliskan lambang bilangan 0–20</code><br>Kode boleh dikosongkan.</p>
        <textarea id="tp-paste" rows="8" placeholder="MTK.1.1 | ...&#10;MTK.1.2 | ..."></textarea>
        <div id="tp-paste-prev" class="muted small" style="margin-top:10px"></div>`,
      onOpen: (md) => {
        const ta = $('#tp-paste', md.el), pv = $('#tp-paste-prev', md.el);
        ta.oninput = () => {
          const it = parseTP(ta.value);
          pv.innerHTML = it.length ? `<b>${it.length} TP terbaca:</b><ol class="tp-list" style="margin-top:6px">${it.map(x => `<li><span class="tp-kode">${esc(x.kode_tp || '•')}</span><span class="tp-desk">${esc(x.deskripsi_tp)}</span><span></span></li>`).join('')}</ol>` : '';
        };
        setTimeout(() => ta.focus(), 50);
      },
      buttons: [{ label: 'Batal' }, { label: 'Simpan Semua', cls: 'btn-gold', onClick: async (md) => {
        const items = parseTP($('#tp-paste', md.el).value);
        if (!items.length) throw new Error('Belum ada TP yang ditempel.');
        terima(await API.call('saveTPBatch', { id_cp, kelas, items }, { loading: `Menyimpan ${items.length} TP...` }));
      } }]
    });
  };

  // ----- Form CP manual -----
  const formCP = (c = {}) => openModal({
    title: c.id_cp ? 'Edit CP' : 'Tambah CP Manual',
    body: `<div class="form-grid">
      <label>Fase<select name="fase">${['A', 'B', 'C'].map(f => `<option value="${f}" ${(c.fase || State.cpFase) === f ? 'selected' : ''}>Fase ${f} (kelas ${kelasFase(f).join('–')})</option>`).join('')}</select></label>
      <label>Elemen<input name="elemen" value="${esc(c.elemen)}" placeholder="mis. Bilangan"></label>
      <label class="span2">Deskripsi CP<textarea name="deskripsi_cp" rows="6">${esc(c.deskripsi_cp)}</textarea></label>
      <label class="span2">Sumber dokumen<input name="sumber_dokumen" value="${esc(c.sumber_dokumen || '')}" placeholder="mis. Keputusan BSKAP tentang CP"></label>
    </div>`,
    buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
      const d = { ...formData(md.el), id_mapel: State.cpMapel };
      if (c.id_cp) d.id_cp = c.id_cp;
      State.cpFase = d.fase; syncTabs();
      terima(await API.call('saveCP', d, { loading: 'Menyimpan...' }));
    } }]
  });

  // ----- Form TP manual -----
  const formTP = (t = {}) => openModal({
    title: t.id_tp ? 'Edit TP' : `Tambah TP Kelas ${t.kelas}`,
    body: `<div class="form-grid">
      <label>Kode TP<input name="kode_tp" value="${esc(t.kode_tp)}" placeholder="${esc((cariMapel(State.cpMapel)?.singkatan || 'MP') + '.' + t.kelas + '.1')}"></label>
      <label>Kelas<input value="${esc(t.kelas)}" disabled></label>
      ${t.id_tp ? `<label>Urutan<input name="urutan" type="number" min="1" value="${esc(t.urutan)}"></label>` : ''}
      <label class="span2">Deskripsi TP<textarea name="deskripsi_tp" rows="4">${esc(t.deskripsi_tp)}</textarea></label>
    </div>`,
    buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
      const d = { ...formData(md.el), id_cp: t.id_cp, kelas: t.kelas };
      if (t.id_tp) d.id_tp = t.id_tp;
      terima(await API.call('saveTP', d, { loading: 'Menyimpan...' }));
    } }]
  });

  // ----- Unggah PDF CP → AI ekstrak → pratinjau → simpan -----
  const uploadCP = () => {
    const m = cariMapel(State.cpMapel);
    let hasil = null;
    openModal({
      title: `Unggah Dokumen CP — ${m.nama_mapel}`, wide: true,
      body: `
        <div class="upload-zone" id="up-zone">
          <input type="file" id="up-file" accept="application/pdf,image/jpeg,image/png">
          <p>📄 Pilih file <b>PDF / JPG / PNG</b> dokumen CP resmi (maks. 15 MB)</p>
          <p class="muted small">AI akan membaca CP Fase A, B, dan C. Hasilnya bisa Bapak periksa dulu sebelum disimpan.</p>
        </div>
        <div id="up-preview"></div>`,
      buttons: [
        { label: 'Tutup' },
        { label: '✨ Baca dengan AI', cls: 'btn-ghost', onClick: async (md) => {
          const f = $('#up-file', md.el).files[0];
          if (!f) throw new Error('Pilih file terlebih dahulu.');
          if (f.size > 15 * 1024 * 1024) throw new Error('Ukuran file maksimal 15 MB.');
          const base64 = await fileToBase64(f);
          const r = await API.call('uploadCP', { id_mapel: m.id_mapel, fileName: f.name, mimeType: f.type, base64 },
            { loading: 'AI sedang membaca dokumen CP... (bisa 1–2 menit)' });
          hasil = r.data;
          renderPreview(md);
          toast(r.message, hasil.items.length ? 'success' : 'info');
          return false;
        } },
        { label: 'Simpan yang dicentang', cls: 'btn-gold', onClick: async (md) => {
          if (!hasil) throw new Error('Baca dokumen dengan AI terlebih dahulu.');
          const items = $$('.pv-row', md.el).filter(r => $('.pv-cek', r).checked).map(r => ({
            fase: $('.pv-fase', r).value, elemen: $('.pv-elemen', r).value, deskripsi_cp: $('.pv-desk', r).value
          }));
          terima(await API.call('saveCPBatch', { id_mapel: m.id_mapel, sumber: hasil.fileName, items }, { loading: 'Menyimpan CP...' }));
        } }
      ]
    });
    const renderPreview = (md) => {
      const box = $('#up-preview', md.el);
      if (!hasil.items.length) { box.innerHTML = `<p class="muted">Tidak ada CP yang terbaca. Pastikan dokumen berisi CP mapel ini.</p>`; return; }
      box.innerHTML = `
        <div class="pv-head"><b>${hasil.items.length} CP terbaca</b> · <a href="${esc(hasil.fileUrl)}" target="_blank" rel="noopener">lihat file di Drive ↗</a>
          <label class="check"><input type="checkbox" id="pv-all" checked> Centang semua</label></div>
        <div class="pv-list">
          ${hasil.items.map(it => `
            <div class="pv-row">
              <input type="checkbox" class="pv-cek" checked>
              <select class="pv-fase">${['A', 'B', 'C'].map(f => `<option ${it.fase === f ? 'selected' : ''}>${f}</option>`).join('')}</select>
              <input class="pv-elemen" value="${esc(it.elemen)}" placeholder="Elemen">
              <textarea class="pv-desk" rows="3">${esc(it.deskripsi_cp)}</textarea>
            </div>`).join('')}
        </div>`;
      $('#pv-all', box).onchange = e => $$('.pv-cek', box).forEach(c => c.checked = e.target.checked);
    };
  };

  // ----- AI usulkan TP → pratinjau → simpan -----
  const aiTP = (id_cp, kelas) => {
    if (!State.boot.geminiSiap) { toast('Isi API key Gemini dulu di menu Pengaturan.', 'error'); return; }
    let items = [];
    openModal({
      title: `✨ Usulan TP Kelas ${kelas} dari AI`, wide: true,
      body: `
        <p class="muted small cp-quote">${esc(data.cp.find(c => c.id_cp === id_cp)?.deskripsi_cp || '')}</p>
        <div class="row-inline"><label class="inline">Jumlah TP <input type="number" id="ai-n" min="1" max="12" value="4"></label></div>
        <div id="ai-preview"><p class="muted">Klik <b>Buat Usulan</b> untuk meminta AI menyusun TP.</p></div>`,
      buttons: [
        { label: 'Tutup' },
        { label: '✨ Buat Usulan', cls: 'btn-ghost', onClick: async (md) => {
          const r = await API.call('aiUsulTP', { id_cp, kelas, jumlah: $('#ai-n', md.el).value }, { loading: 'AI sedang menyusun TP...' });
          items = r.data.items;
          $('#ai-preview', md.el).innerHTML = items.length ? `<div class="pv-list">${items.map(it => `
            <div class="pv-row tp-row">
              <input type="checkbox" class="pv-cek" checked>
              <input class="pv-kode" value="${esc(it.kode_tp)}">
              <textarea class="pv-desk" rows="2">${esc(it.deskripsi_tp)}</textarea>
            </div>`).join('')}</div>` : `<p class="muted">AI tidak menghasilkan usulan. Coba lagi.</p>`;
          return false;
        } },
        { label: 'Simpan yang dicentang', cls: 'btn-gold', onClick: async (md) => {
          if (!items.length) throw new Error('Buat usulan terlebih dahulu.');
          const pilih = $$('.pv-row', md.el).filter(r => $('.pv-cek', r).checked).map(r => ({ kode_tp: $('.pv-kode', r).value, deskripsi_tp: $('.pv-desk', r).value }));
          terima(await API.call('saveTPBatch', { id_cp, kelas, items: pilih }, { loading: 'Menyimpan TP...' }));
        } }
      ]
    });
  };

  const syncTabs = () => $$('#tabs-fase .tab', el).forEach(t => t.classList.toggle('active', t.dataset.fase === State.cpFase));
  $('#sel-mapel', el).onchange = e => { State.cpMapel = e.target.value; muat(); };
  $$('#tabs-fase .tab', el).forEach(t => t.onclick = () => { State.cpFase = t.dataset.fase; syncTabs(); draw(); });
  $('#btn-add-cp', el).onclick = () => formCP();
  $('#btn-upload-cp', el).onclick = () => {
    if (!State.boot.geminiSiap) { toast('Isi API key Gemini dulu di menu Pengaturan.', 'error'); return; }
    uploadCP();
  };
  muat();
};

// ============================================
// KERANGKA BAKU
// ============================================
Pages.kerangka = async (el) => {
  const set = (d) => { State.boot.kerangkaBab = d.kerangkaBab; State.boot.kerangkaBuku = d.kerangkaBuku; };

  const draw = () => {
    const rub = State.boot.kerangkaBab;
    const awal = State.boot.kerangkaBuku.filter(x => x.posisi === 'awal');
    const akhir = State.boot.kerangkaBuku.filter(x => x.posisi === 'akhir');
    const bagianList = (arr, pos) => `
      <ul class="sort-list">${arr.map((x, i) => `
        <li class="${isTrue(x.aktif) ? '' : 'off'}">
          <span class="sort-btns"><button class="icon-btn sm" data-up-bg="${esc(x.id_bagian)}" ${i === 0 ? 'disabled' : ''}>▲</button><button class="icon-btn sm" data-dn-bg="${esc(x.id_bagian)}" ${i === arr.length - 1 ? 'disabled' : ''}>▼</button></span>
          <span class="grow">${esc(x.nama_bagian)} <span class="chip chip-sm">${esc(x.sumber)}</span></span>
          <button class="icon-btn sm" data-edit-bg="${esc(x.id_bagian)}">✎</button>
        </li>`).join('')}</ul>
      <button class="btn btn-ghost btn-sm" data-add-bg="${pos}">＋ Bagian ${pos}</button>`;

    el.innerHTML = `
      <div class="grid two">
        <div class="glass card">
          <div class="card-head"><h3>Rubrik Setiap Bab</h3><button class="btn btn-gold btn-sm" id="add-rb">＋ Rubrik</button></div>
          <p class="muted small">Setiap bab baru otomatis berisi rubrik aktif sesuai urutan ini, lalu diisi AI.</p>
          <ul class="sort-list rubrik">${rub.map((r, i) => `
            <li class="${isTrue(r.aktif) ? '' : 'off'}">
              <span class="sort-btns"><button class="icon-btn sm" data-up="${esc(r.id_rubrik)}" ${i === 0 ? 'disabled' : ''}>▲</button><button class="icon-btn sm" data-dn="${esc(r.id_rubrik)}" ${i === rub.length - 1 ? 'disabled' : ''}>▼</button></span>
              <span class="rb-ic">${esc(r.ikon)}</span>
              <span class="grow"><b>${esc(r.nama_rubrik)}</b><small>${esc(r.deskripsi)}</small></span>
              <span class="chip chip-sm">${esc(r.kaitan)}</span>
              <label class="switch sm"><input type="checkbox" data-tg="${esc(r.id_rubrik)}" ${isTrue(r.aktif) ? 'checked' : ''}><i></i></label>
              <button class="icon-btn sm" data-edit-rb="${esc(r.id_rubrik)}">✎</button>
            </li>`).join('')}</ul>
        </div>

        <div class="col">
          <div class="glass card">
            <div class="card-head"><h3>Bagian Awal Buku</h3></div>
            ${bagianList(awal, 'awal')}
          </div>
          <div class="glass card">
            <div class="card-head"><h3>Bagian Akhir Buku</h3></div>
            ${bagianList(akhir, 'akhir')}
          </div>
          <div class="glass card preview-petunjuk">
            <div class="card-head"><h3>Pratinjau "Petunjuk Penggunaan Buku"</h3></div>
            <div class="ikon-grid">${rub.filter(r => isTrue(r.aktif)).map(r => `<div><span>${esc(r.ikon)}</span><b>${esc(r.nama_rubrik)}</b><small>${esc(r.deskripsi)}</small></div>`).join('')}</div>
          </div>
        </div>
      </div>`;

    // Rubrik: urutan
    const geser = async (arr, id, arah, action, key) => {
      const i = arr.findIndex(x => x[key] === id), j = i + arah;
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      draw(); // optimistic
      try { const r = await API.call(action, { ids: arr.map(x => x[key]) }); set(r.data); }
      catch (err) { toast(err.message, 'error'); const r = await App.muatBoot(true); set(r); draw(); }
    };
    $$('[data-up]', el).forEach(b => b.onclick = () => geser(State.boot.kerangkaBab, b.dataset.up, -1, 'reorderRubrik', 'id_rubrik'));
    $$('[data-dn]', el).forEach(b => b.onclick = () => geser(State.boot.kerangkaBab, b.dataset.dn, 1, 'reorderRubrik', 'id_rubrik'));
    $$('[data-tg]', el).forEach(cb => cb.onchange = async () => {
      const r0 = State.boot.kerangkaBab.find(x => x.id_rubrik === cb.dataset.tg);
      try { const r = await API.call('saveRubrik', { ...r0, aktif: cb.checked }); set(r.data); draw(); }
      catch (err) { toast(err.message, 'error'); cb.checked = !cb.checked; }
    });
    $$('[data-edit-rb]', el).forEach(b => b.onclick = () => formRubrik(State.boot.kerangkaBab.find(x => x.id_rubrik === b.dataset.editRb)));
    $('#add-rb', el).onclick = () => formRubrik();

    // Bagian buku: urutan per posisi
    const geserBg = (id, arah) => {
      const item = State.boot.kerangkaBuku.find(x => x.id_bagian === id);
      const arr = State.boot.kerangkaBuku.filter(x => x.posisi === item.posisi);
      const i = arr.indexOf(item), j = i + arah;
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      const lain = State.boot.kerangkaBuku.filter(x => x.posisi !== item.posisi);
      State.boot.kerangkaBuku = item.posisi === 'awal' ? [...arr, ...lain] : [...lain, ...arr];
      draw();
      API.call('reorderBagian', { ids: arr.map(x => x.id_bagian) }).then(r => set(r.data)).catch(err => toast(err.message, 'error'));
    };
    $$('[data-up-bg]', el).forEach(b => b.onclick = () => geserBg(b.dataset.upBg, -1));
    $$('[data-dn-bg]', el).forEach(b => b.onclick = () => geserBg(b.dataset.dnBg, 1));
    $$('[data-edit-bg]', el).forEach(b => b.onclick = () => formBagian(State.boot.kerangkaBuku.find(x => x.id_bagian === b.dataset.editBg)));
    $$('[data-add-bg]', el).forEach(b => b.onclick = () => formBagian({ posisi: b.dataset.addBg, aktif: 'TRUE' }));
  };

  const formRubrik = (r = {}) => openModal({
    title: r.id_rubrik ? 'Edit Rubrik' : 'Tambah Rubrik',
    body: `<div class="form-grid">
      <label>Ikon (emoji)<input name="ikon" value="${esc(r.ikon || '📌')}" maxlength="8"></label>
      <label>Nama rubrik<input name="nama_rubrik" value="${esc(r.nama_rubrik)}"></label>
      <label class="span2">Deskripsi / isi rubrik<textarea name="deskripsi" rows="3">${esc(r.deskripsi)}</textarea></label>
      <label class="span2">Kaitan (nilai/prinsip)<input name="kaitan" value="${esc(r.kaitan)}"></label>
      <label class="check span2"><input type="checkbox" name="aktif" ${r.id_rubrik ? (isTrue(r.aktif) ? 'checked' : '') : 'checked'}> Aktif</label>
    </div>`,
    buttons: [
      ...(r.id_rubrik && !isTrue(r.wajib) ? [{ label: '🗑 Hapus', cls: 'btn-danger', onClick: async () => {
        if (!(await confirmDialog('Hapus rubrik ini?'))) return false;
        const x = await API.call('deleteRubrik', { id_rubrik: r.id_rubrik }, { loading: 'Menghapus...' }); set(x.data); toast(x.message); draw();
      } }] : []),
      { label: 'Batal' },
      { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
        const d = formData(md.el); if (r.id_rubrik) d.id_rubrik = r.id_rubrik;
        const x = await API.call('saveRubrik', d, { loading: 'Menyimpan...' }); set(x.data); toast(x.message); draw();
      } }
    ]
  });

  const formBagian = (g = {}) => openModal({
    title: g.id_bagian ? 'Edit Bagian Buku' : `Tambah Bagian ${g.posisi}`,
    body: `<div class="form-grid">
      <label class="span2">Nama bagian<input name="nama_bagian" value="${esc(g.nama_bagian)}"></label>
      <label>Posisi<select name="posisi">${['awal', 'akhir'].map(p => `<option ${g.posisi === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label>Sumber isi<select name="sumber">${['otomatis', 'AI', 'manual'].map(s => `<option ${g.sumber === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label class="check span2"><input type="checkbox" name="aktif" ${isTrue(g.aktif) ? 'checked' : ''}> Aktif (ikut dicetak)</label>
    </div>`,
    buttons: [
      ...(g.id_bagian ? [{ label: '🗑 Hapus', cls: 'btn-danger', onClick: async () => {
        if (!(await confirmDialog('Hapus bagian ini dari kerangka buku?'))) return false;
        const x = await API.call('deleteBagian', { id_bagian: g.id_bagian }, { loading: 'Menghapus...' }); set(x.data); toast(x.message); draw();
      } }] : []),
      { label: 'Batal' },
      { label: 'Simpan', cls: 'btn-gold', onClick: async (md) => {
        const d = formData(md.el); if (g.id_bagian) d.id_bagian = g.id_bagian;
        const x = await API.call('saveBagian', d, { loading: 'Menyimpan...' }); set(x.data); toast(x.message); draw();
      } }
    ]
  });

  draw();
};

// ============================================
// PENGATURAN
// ============================================
Pages.pengaturan = async (el) => {
  const p = State.boot.pengaturan;
  const UKURAN = { B5: [17.6, 25], A4: [21, 29.7], A5: [14.8, 21] };

  el.innerHTML = `
    <div class="grid two">
      <form class="glass card" id="f-umum">
        <div class="card-head"><h3>🏫 Umum & Ukuran Buku</h3></div>
        <div class="form-grid">
          <label class="span2">Nama sekolah<input name="NAMA_SEKOLAH" value="${esc(p.NAMA_SEKOLAH)}"></label>
          <label>Email penerima hasil buku<input name="EMAIL_TUJUAN" type="email" value="${esc(p.EMAIL_TUJUAN)}"></label>
          <label>Tahun ajaran<input name="TAHUN_AJARAN" value="${esc(p.TAHUN_AJARAN)}" placeholder="2026/2027"></label>
          <label>Kelas yang sedang dikerjakan<select name="KELAS_FOKUS">${[1, 2, 3, 4, 5, 6].map(k => `<option ${Number(p.KELAS_FOKUS) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
          <label>Ukuran kertas<select name="UKURAN_DEFAULT" id="sel-ukuran">${['B5', 'A4', 'A5', 'Kustom'].map(u => `<option ${p.UKURAN_DEFAULT === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
          <label>Lebar (cm)<input name="LEBAR_CM" id="in-lebar" type="number" step="0.1" value="${esc(p.LEBAR_CM)}"></label>
          <label>Tinggi (cm)<input name="TINGGI_CM" id="in-tinggi" type="number" step="0.1" value="${esc(p.TINGGI_CM)}"></label>
          <label>Huruf judul<input name="FONT_JUDUL" value="${esc(p.FONT_JUDUL)}"></label>
          <label>Huruf isi<input name="FONT_ISI" value="${esc(p.FONT_ISI)}"></label>
          <label class="span2">Nilai Islamic Worldview (selalu dikirim ke AI)<textarea name="NILAI_ISLAMIC_WORLDVIEW" rows="4">${esc(p.NILAI_ISLAMIC_WORLDVIEW)}</textarea></label>
        </div>
        <div class="card-actions end"><button class="btn btn-gold" type="submit">Simpan Pengaturan</button></div>
      </form>

      <div class="col">
        <form class="glass card" id="f-gemini">
          <div class="card-head"><h3>🤖 Kunci AI Gemini</h3><span class="badge ${State.boot.geminiSiap ? 'badge-ok' : 'badge-warn'}">${State.boot.geminiSiap ? 'Sudah diisi' : 'Belum diisi'}</span></div>
          <p class="muted small">Buat API key gratis di <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio ↗</a>, lalu tempel di sini. Kunci disimpan aman di server dan tidak pernah ditampilkan lagi.</p>
          <div class="form-grid">
            <label class="span2">API key baru<input name="key" type="password" placeholder="${State.boot.geminiSiap ? '•••••••• (kosongkan jika tidak diganti)' : 'AIza...'}" autocomplete="off"></label>
            <label class="span2">Model<input name="GEMINI_MODEL" value="${esc(p.GEMINI_MODEL)}"></label>
          </div>
          <div class="card-actions end">
            <button class="btn btn-ghost" type="button" id="btn-test">🔌 Tes Koneksi</button>
            <button class="btn btn-gold" type="submit">Simpan</button>
          </div>
        </form>

        <form class="glass card" id="f-pin">
          <div class="card-head"><h3>🔐 Ganti PIN Admin</h3></div>
          <div class="form-grid">
            <label>PIN lama<input name="pinLama" type="password" inputmode="numeric" maxlength="8"></label>
            <label>PIN baru (4–8 angka)<input name="pinBaru" type="password" inputmode="numeric" maxlength="8"></label>
            <label class="span2">Ulangi PIN baru<input name="pinUlang" type="password" inputmode="numeric" maxlength="8"></label>
          </div>
          <div class="card-actions end"><button class="btn btn-gold" type="submit">Ganti PIN</button></div>
        </form>
        <p class="muted small center">Versi server: ${esc(State.boot.versi)}</p>
      </div>
    </div>`;

  $('#sel-ukuran', el).onchange = e => {
    const u = UKURAN[e.target.value];
    if (u) { $('#in-lebar', el).value = u[0]; $('#in-tinggi', el).value = u[1]; }
  };
  ['#in-lebar', '#in-tinggi'].forEach(s => $(s, el).oninput = () => { $('#sel-ukuran', el).value = 'Kustom'; });

  $('#f-umum', el).onsubmit = async e => {
    e.preventDefault();
    try { const r = await API.call('savePengaturan', formData(e.target), { loading: 'Menyimpan...' }); State.boot.pengaturan = r.data; toast(r.message); }
    catch (err) { toast(err.message, 'error'); }
  };
  $('#f-gemini', el).onsubmit = async e => {
    e.preventDefault();
    const d = formData(e.target);
    try {
      showLoading(true, 'Menyimpan...');
      if (d.key.trim()) { await API.call('setGeminiKey', { key: d.key.trim() }); State.boot.geminiSiap = true; App.updateBadge(); }
      const r = await API.call('savePengaturan', { GEMINI_MODEL: d.GEMINI_MODEL });
      State.boot.pengaturan = r.data;
      toast('Pengaturan Gemini disimpan.');
      Pages.pengaturan(el);
    } catch (err) { toast(err.message, 'error'); }
    finally { showLoading(false); }
  };
  $('#btn-test', el).onclick = async () => {
    try { const r = await API.call('testGemini', {}, { loading: 'Menghubungi Gemini...' }); toast(r.message); }
    catch (err) { toast(err.message, 'error'); }
  };
  $('#f-pin', el).onsubmit = async e => {
    e.preventDefault();
    const d = formData(e.target);
    if (d.pinBaru !== d.pinUlang) return toast('Pengulangan PIN baru tidak sama.', 'error');
    try { const r = await API.call('gantiPin', { pinLama: d.pinLama, pinBaru: d.pinBaru }, { loading: 'Mengganti PIN...' }); toast(r.message); e.target.reset(); }
    catch (err) { toast(err.message, 'error'); }
  };
};
