# 📋 Panduan Instalasi — Buku Islamic Worldview (Tahap 1)
Sekolah Dasar Quran Nufais

Ada 3 bagian: **A. Backend (Apps Script)** → **B. Kunci AI Gemini** → **C. Frontend (GitHub Pages)**. Kerjakan berurutan.

---

## A. Backend — Google Apps Script

1. Buka **https://script.google.com** → klik **Proyek baru**.
2. Ganti nama proyek (kiri atas) menjadi **Buku Islamic Worldview API**.
3. Hapus semua isi `Code.gs`, lalu **tempel seluruh isi file `Kode.gs`**. Tekan **⌘ + S** untuk menyimpan.
4. **Ganti PIN awal**: tekan **⌘ + F** dan cari `PIN_AWAL`. Ganti `'123456'` dengan PIN pilihan Bapak (4–8 angka), lalu simpan.
5. Jalankan setup **SEKALI saja**:
   - Di bilah atas, pilih fungsi **`setupAppEnvironment`**, lalu klik **▶ Jalankan**.
   - Akan muncul permintaan izin: klik **Tinjau izin**, pilih akun Google Bapak, klik **Lanjutan**, lalu **Buka Buku Islamic Worldview API (tidak aman)**, lalu **Izinkan**.
     *(Peringatan "tidak aman" itu normal karena aplikasinya buatan Bapak sendiri.)*
   - Tunggu sampai **Log eksekusi** menampilkan `✅ Setup selesai!`
   - Cek Google Drive. Harus sudah ada folder **Buku Islamic Worldview** berisi 5 subfolder dan file **Database — Buku Islamic Worldview**.
   - ⚠️ **Jangan** jalankan setup untuk kedua kalinya. Kalau tidak sengaja menjalankannya lagi, setup akan menolak sendiri, jadi tetap aman.
6. **Deploy**: klik tombol biru **Terapkan** (Deploy), lalu **Deployment baru**.
   - Klik ⚙️ di samping "Pilih jenis", lalu pilih **Aplikasi web**.
   - **Jalankan sebagai: Saya**
   - **Yang memiliki akses: Siapa saja** (Anyone)
     *(Ini aman karena setiap permintaan tetap diperiksa PIN Admin.)*
   - Klik **Terapkan**, lalu **salin URL aplikasi web** yang berakhiran `/exec`.

> 🔁 **Setiap kali Kode.gs diperbarui** (misalnya di Tahap 2), buka **Terapkan → Kelola deployment → ✏️ Edit → Versi: Versi baru → Terapkan**. Dengan cara ini URL `/exec` **tetap sama**, jadi frontend tidak perlu diubah.

---

## B. Kunci AI Gemini

1. Buka **https://aistudio.google.com/apikey**, lalu masuk dengan akun Google.
2. Klik **Create API key** dan salin kuncinya (diawali `AIza...`).
3. Simpan dulu di Notes. Kunci ini ditempel di aplikasi pada langkah C-8.

---

## C. Frontend — GitHub Pages (di MacBook)

### C-1. Ekstrak ZIP
Klik dua kali file **`buku-islamic-worldview.zip`** di folder **Downloads**. Hasilnya folder **`buku-islamic-worldview`**.

> ✅ **Folder inilah yang nanti di-`git init`**: `~/Downloads/buku-islamic-worldview`. Jangan masuk lebih dalam ke folder `js` atau `css`, dan jangan naik satu level ke `Downloads`.

### C-2. Isi URL backend
Buka file `js/config.js` dengan **TextEdit**. Ganti `PASTE_URL_EXEC_DI_SINI` dengan URL `/exec` dari langkah A-6, lalu simpan.
```js
const GAS_URL = 'https://script.google.com/macros/s/AKfycb..../exec';
```
*(Di TextEdit, gunakan menu **Format → Make Plain Text** agar tanda kutip tidak berubah bentuk.)*

### C-3. Buat repository di GitHub
Buka github.com, klik **+**, lalu **New repository**.
- Nama: **`buku-islamic-worldview`**
- Pilih **Public**
- **Jangan** centang README, .gitignore, atau license.
- Klik **Create repository**.

### C-4. Buka Terminal di folder yang benar
Buka **Terminal** (⌘ + Spasi, ketik "Terminal"), lalu jalankan:
```bash
cd ~/Downloads/buku-islamic-worldview
ls
```
Pastikan yang muncul adalah: `index.html  README.md  PANDUAN-INSTALASI.md  css  js`.
Kalau `index.html` **tidak** terlihat, berhenti dan jangan lanjut.

### C-5. Kirim ke GitHub (jalankan satu per satu)
```bash
git init
git add .
git commit -m "Tahap 1"
git branch -M main
git remote add origin https://github.com/dededangsudjana05-stack/buku-islamic-worldview.git
git push -u origin main
```
Saat diminta **Password**, tempel **Personal Access Token** (`ghp_...`), bukan password akun. Layar memang tidak menampilkan apa-apa saat token ditempel. Itu normal, langsung tekan Enter.

Push dianggap berhasil kalau muncul `* [new branch] main -> main`.

### C-6. Aktifkan GitHub Pages
Di repo, buka **Settings → Pages** lalu atur:
- **Source:** Deploy from a branch
- **Branch:** `main` / `(root)`, lalu klik **Save**
- Centang **Enforce HTTPS**

Tunggu 1–2 menit. Situs Bapak akan aktif di:
**https://dededangsudjana05-stack.github.io/buku-islamic-worldview/**

### C-7. Masuk
Buka alamat tersebut dan masukkan **PIN Admin** dari langkah A-4.

### C-8. Atur aplikasi
1. Buka **Pengaturan → Kunci AI Gemini**, tempel API key, klik **Simpan**, lalu klik **Tes Koneksi**.
2. Segera **ganti PIN** di menu Pengaturan.
3. Buka **CP & TP**, pilih mapel, lalu klik **Unggah PDF CP (AI)**. Periksa hasil bacaan AI, lalu simpan.
4. Untuk setiap CP, klik **✨ Usulkan TP (AI)** di kolom **Kelas 1**.

---

## 🔁 Update frontend nanti (Tahap 2 dan seterusnya)
Timpa file-file lama dengan yang baru di folder yang sama, tetapi **jangan menimpa `js/config.js`**. Setelah itu jalankan:
```bash
cd ~/Downloads/buku-islamic-worldview
git add .
git commit -m "Tahap 2"
git push
```
Kalau tampilan masih versi lama, tekan **⌘ + Shift + R**.

---

## 🆘 Masalah umum
| Gejala | Solusi |
|---|---|
| "GAS_URL belum diisi" | Isi URL di `js/config.js`, lalu push ulang |
| "Tidak bisa terhubung ke server" | Cek akses deployment harus **Siapa saja**, dan URL harus berakhiran `/exec` |
| PIN salah 5 kali, akses terkunci | Tunggu 15 menit |
| Lupa PIN | Di Apps Script, ubah `PIN_BARU` di fungsi `resetPinAdmin`, lalu jalankan fungsi itu |
| Gemini error 429 | Kuota gratis sedang penuh. Tunggu 1 menit lalu coba lagi |
| Situs 404 | Pastikan `index.html` terlihat di halaman depan repo GitHub. Kalau yang terlihat malah folder, berarti salah folder saat `git init` |
