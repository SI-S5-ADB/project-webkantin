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

Peran disimpan di `users/{uid}` (`role`: `operator`, `kasir`, `admin`; plus
`nama` dan `email`) dan dipakai aplikasi maupun Firestore Rules.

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

Akun yang pertama kali login otomatis tercatat sebagai Operator. Untuk akun
owner/admin pertama, buka `users/{uid}` di Firebase Console dan ubah `role`
menjadi `admin`; setelah itu peran akun lain diatur dari menu **Pengguna**.

## Struktur singkat

```
src/
  main.jsx        komponen aplikasi (Dashboard, POS, Products, Incoming,
                  Opname, Expenses, Reports, Pengguna, Modal)
  Login.jsx       form login email/sandi
  stokService.js  semua penulisan Firestore lewat tulis() (cek internet,
                  transaksi, kunci anti klik ganda)
  laporan.js      hitung & hook baca ringkasan harian
  pengeluaran.js  baca pengeluaran operasional
  kategori.js     daftar kategori + validasi
  peran.js        matriks izin menu + hook peran akun
  firebase.js     inisialisasi Firebase dari env
```

Collection Firestore: `barang`, `transaksi`, `pergerakanStok`,
`ringkasanHarian`, `pengeluaran`, `pengaturan`, `users`.
