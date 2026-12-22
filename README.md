# Biber Food POS

Aplikasi point of sale kantin Biber Food (React + Vite + Firebase Firestore/Auth).
Dokumen masukan client dan hasil pengerjaannya ada di `revisi-client.md`,
`LAPORAN-IMPLEMENTASI.md`, `KAJIAN-REV-009-010.md`, dan `UJI-BARKODE.md`.

## Menjalankan lokal

```bash
npm install
cp .env.example .env      # isi kredensial Firebase proyek biber-food
npm run dev
```

Nilai `.env` diambil dari Firebase Console → Project settings → Your apps.
`serviceAccountKey.json` dan isi folder `seed/` tidak boleh di-commit.

## Deploy

- Hosting: otomatis lewat GitHub Actions (`.github/workflows/firebase-deploy.yml`)
  setiap push ke `main`.
- Firestore Rules: **manual**, `firebase deploy --only firestore:rules` atau
  salin `firestore.rules` ke Firebase Console. Aturan lama sudah kedaluwarsa,
  jadi publish ini wajib sebelum aplikasi bisa membaca/menulis data.

## Peran dan hak akses

Peran disimpan di `users/{uid}` (`role`: `menunggu`, `operator`, `kasir`,
`admin`; plus `nama` dan `email`) dan dipakai aplikasi maupun Firestore Rules.

| Menu | Operator | Kasir | Admin |
|---|---|---|---|
| Dashboard | ✓ | ✓ | ✓ |
| Kasir / Transaksi | ✓ | ✓ | ✓ |
| Data Barang | ✓ | – | ✓ |
| Barang Masuk | ✓ | – | ✓ |
| Stok Opname | ✓ | – | ✓ |
| Biaya Operasional | ✓ | – | ✓ |
| Laporan Keuangan | – | – | ✓ |
| Pengguna | – | – | ✓ |

Akun baru **mendaftar sendiri** lewat halaman Daftar (nama, email, kata sandi)
dan langsung tercatat di `users/{uid}` dengan `role: "menunggu"`. Akun menunggu
hanya melihat halaman "Menunggu persetujuan admin" — tanpa menu dan tanpa akses
baca ke koleksi toko (dibatasi juga di Firestore Rules). Admin membuka menu
**Pengguna**, memilih peran (Operator/Kasir/Admin), lalu menekan **Setujui**.
Untuk akun owner/admin pertama, buka `users/{uid}` di Firebase Console dan ubah
`role` menjadi `admin`; setelah itu peran akun lain diatur dari menu **Pengguna**.
Lupa kata sandi: tautan "Lupa kata sandi?" di halaman masuk mengirim email
pengaturan ulang lewat Firebase Auth. Tombol **Masuk dengan Google**
(`GoogleAuthProvider` + `signInWithPopup`) ada di bawah tombol Masuk dengan
pemisah "atau"; bila popup diblokir browser, aplikasi otomatis beralih ke
`signInWithRedirect` dan hasilnya dibaca `getRedirectResult` saat halaman
dimuat. Akun Google baru otomatis dicatat sebagai `menunggu` dan mengikuti
alur persetujuan admin yang sama.

## Struktur singkat

```
src/
  main.jsx        titik masuk: sesi Firebase + Login; App dimuat lazy
  App.jsx         shell aplikasi (sidebar, header, lonceng, profil, menu)
  pages/          satu berkas per halaman, dimuat React.lazy saat menu dibuka
                  dashboard, pos, products, incoming, opname, expenses,
                  reports, users
  ui.jsx          helper bersama: format, Foto, Modal, Stat, dibanding, persen
  ScanKamera.jsx  pemindai barcode kamera (BarcodeDetector atau @zxing/browser,
                  dimuat lazy saat tombol Scan diklik)
  DatePicker.jsx  kalender popup untuk tombol tanggal di header (dimuat lazy)
  suara.js        bunyi notifikasi (autoplay-safe, batas 30 detik, simpan bisu)
  public/sound/   notif.wav (15,9 KB) dipakai src/suara.js
  public/img/produk/thumb/  thumbnail WebP 200px untuk daftar (scripts/buat-thumb.py)
  Login.jsx       form masuk, daftar akun, dan lupa kata sandi
  stokService.js  semua penulisan Firestore lewat tulis() (cek internet,
                  transaksi, kunci anti klik ganda)
  laporan.js      hitung & hook baca ringkasan harian
  pengeluaran.js  baca pengeluaran operasional
  kategori.js     daftar kategori + validasi
  peran.js        matriks izin menu + hook peran akun
  notifikasi.js   isi lonceng: ringkasan stok + barang masuk belum diproses
  firebase.js     inisialisasi Firebase + Auth (tanpa Firestore)
  db.js           Firestore (dipisah agar halaman login tetap ringan)
vite.config.js    manualChunks: firebase-app, firebase-auth, firebase-firestore,
                  react
public/img/
  logo-biber.jpg       logo persegi (JPG berlatar merah, 150×150): layar masuk,
                       header HP, sidebar lipat
  logo-biber-wide.jpg  logo lebar (150×76): sidebar penuh, panel merah login
public/fonts/
  dm-sans-latin.woff2            DM Sans 400–700 (variable)
  plus-jakarta-sans-latin.woff2  Plus Jakarta Sans 700–800 (variable)
```

Logo aplikasi: `public/favicon-32.png`, `favicon-16.png`, `apple-touch-icon.png`
(dibuat dari `logo-biber.jpg`).

### Warna merek

Satu-satunya sumber warna merek ada di `:root` `src/style.css` — jangan
menulis nilai hex merek langsung di komponen:

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--merah` | `#c62828` | tombol utama (Masuk, Bayar, Simpan, Tambah), chip terpilih, garis omzet, panel login |
| `--merah-tua` | `#8e1b1b` | teks menu aktif, link, badge peran, harga |
| `--merah-lembut` | `#fdecec` | latar menu aktif, badge peran, avatar, latar halaman masuk |
| `--merah-garis` | `#f3c9c9` | garis/tepi aksen merah |
| `--peringatan` | `#a63c22` | error, stok habis, hapus (nuansa beda dari merah merek, selalu dengan ikon) |
| `--peringatan-bg` | `#fcede7` | latar pesan/kotak peringatan |
| `--green` | `#1f6549` | **semantik**: Tersedia, kembalian, untung, status positif |

Semua pasangan teks/latar lolos WCAG AA (lihat `LAPORAN-IMPLEMENTASI.md`).

Collection Firestore: `barang`, `transaksi`, `pergerakanStok`,
`ringkasanHarian`, `pengeluaran`, `pengaturan`, `users`.

## Uji Firestore Rules

```bash
node scripts/uji-rules.mjs        # 83 kasus per peran (admin/operator/kasir/menunggu/tanpa login)
```

Tes memakai Firebase Rules API (`projects:test`), jadi tidak perlu Java atau
emulator. Butuh `firebase login` (atau env `FIREBASE_ACCESS_TOKEN`). Jalankan
sebelum `firebase deploy --only firestore:rules`; skrip keluar dengan kode 1
kalau ada kasus yang tidak sesuai harapan.
