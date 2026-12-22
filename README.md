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
  main.jsx        komponen aplikasi (Dashboard, POS, Products, Incoming,
                  Opname, Expenses, Reports, Pengguna, Modal)
  Login.jsx       form masuk, daftar akun, dan lupa kata sandi
  stokService.js  semua penulisan Firestore lewat tulis() (cek internet,
                  transaksi, kunci anti klik ganda)
  laporan.js      hitung & hook baca ringkasan harian
  pengeluaran.js  baca pengeluaran operasional
  kategori.js     daftar kategori + validasi
  peran.js        matriks izin menu + hook peran akun
  notifikasi.js   isi lonceng: ringkasan stok + barang masuk belum diproses
  firebase.js     inisialisasi Firebase dari env
public/img/
  logo-biber.jpg       logo persegi (JPG berlatar merah, 150×150) untuk layar masuk
  logo-biber-wide.jpg  logo lebar (150×76) untuk panel merah di desktop
  logo-b.jpg           potongan huruf "B" 40×40 untuk ikon sidebar
```

Collection Firestore: `barang`, `transaksi`, `pergerakanStok`,
`ringkasanHarian`, `pengeluaran`, `pengaturan`, `users`.
