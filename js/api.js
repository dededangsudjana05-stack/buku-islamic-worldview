// ============================================
// API — semua komunikasi ke backend GAS lewat fetch POST
// ============================================
const API = {
  KEY: 'biw_token',

  token() { try { return localStorage.getItem(this.KEY) || ''; } catch (e) { return ''; } },
  setToken(t) { try { t ? localStorage.setItem(this.KEY, t) : localStorage.removeItem(this.KEY); } catch (e) { } },

  /**
   * Panggil action di backend.
   * @param {string} action nama action
   * @param {object} data   data yang dikirim
   * @param {object} opt    { loading: 'teks loading' }
   */
  async call(action, data = {}, opt = {}) {
    if (!GAS_URL || GAS_URL.indexOf('script.google.com') < 0) {
      throw new Error('GAS_URL belum diisi di file js/config.js');
    }
    if (opt.loading) showLoading(true, opt.loading);
    try {
      const res = await fetch(GAS_URL, {
        method: 'POST',
        // ⚠️ WAJIB text/plain agar tidak memicu CORS preflight
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, token: this.token(), data }),
        redirect: 'follow'
      });
      let j;
      try { j = await res.json(); } catch (e) { throw new Error('Server tidak memberi jawaban yang valid. Cek deploy Apps Script.'); }
      if (j.code === 'AUTH') { App.keluar(true); throw new Error(j.message); }
      if (!j.success) throw new Error(j.message || 'Terjadi kesalahan.');
      return j;
    } catch (err) {
      if (err instanceof TypeError) throw new Error('Tidak bisa terhubung ke server. Periksa internet atau URL GAS.');
      throw err;
    } finally {
      if (opt.loading) showLoading(false);
    }
  }
};

/** Ubah File menjadi base64 (tanpa awalan data:) */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(new Error('Gagal membaca file.'));
    r.readAsDataURL(file);
  });
}
