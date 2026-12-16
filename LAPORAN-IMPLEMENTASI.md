# Laporan Implementasi Revisi Client

Isi Bagian D (implementasi dan pengujian ulang) untuk 10 item masukan pada
`revisi-client.md`. Kriteria penerimaan dicentang **hanya** bila sudah diuji.

## Rekapitulasi

| REV | Status | Commit | File utama |
|---|---|---|---|
| REV-001 | Selesai implementasi, menunggu uji akun nyata | `17cd955` | `src/peran.js`, `src/main.jsx`, `src/stokService.js`, `firestore.rules` |
| REV-002 | Selesai implementasi, menunggu uji data nyata | `12d2f07` | `src/main.jsx`, `src/stokService.js` |
| REV-003 | Selesai implementasi, menunggu uji data nyata | `9396424` | `src/pengeluaran.js`, `src/stokService.js`, `src/main.jsx` |
| REV-004 | Selesai implementasi, menunggu uji data nyata | `e4af9e3` | `src/laporan.js`, `src/main.jsx` |
| REV-005 | Selesai implementasi | `6e244ed` | `src/kategori.js` |
| REV-006 | Selesai implementasi, menunggu uji data nyata | `fe75997` | `src/kategori.js`, `src/main.jsx`, `src/stokService.js` |
| REV-007 | Selesai implementasi, menunggu uji perangkat | `d8ad880` | `src/main.jsx`, `src/stokService.js` |
| REV-008 | Selesai implementasi, menunggu uji perangkat | `c0b6666` | `src/main.jsx`, `UJI-BARKODE.md` |
| REV-009 | Belum dibangun (menunggu keputusan biaya) | – | `KAJIAN-REV-009-010.md` |
| REV-010 | Belum dibangun (menunggu lingkup) | – | `KAJIAN-REV-009-010.md` |

## Yang sudah diuji

- `npm run build` lulus pada setiap commit.
- Perhitungan laporan: `jumlahRingkasan` menjumlahkan `operasional`; keuntungan
  bersih = (omzet − HPP) − operasional. Contoh: omzet 150.000, HPP 90.000,
  operasional 20.000 → kotor 60.000, bersih 40.000.
- Validasi kategori: kosong, kembar (tanpa beda huruf besar-kecil), dan >24
  karakter ditolak; nama baru yang sah diterima; kategori tak dikenal memakai
  ikon/warna bawaan.
- Matriks izin: operator = dashboard, kasir, data barang, barang masuk, opname,
  biaya operasional; kasir = dashboard, kasir; admin = semua termasuk laporan
  dan pengguna. Peran tak dikenal diperlakukan sebagai operator.
- Halaman login tampil dan aplikasi ter-mount di dev server (tanpa error impor).
- **Firestore Rules dipublikasikan dan diuji langsung di project `biber-food`
  (16 Des 2026).** Uji dilakukan lewat REST API memakai token tiap peran:
  - peran akun yang ada: `admin@gmail.com` = admin, `owner@biber.com` = admin,
    `operator@gmail.com` = operator, `kasir@gmail.com` = kasir;
  - kasir: baca `pengeluaran` ditolak, buat/hapus `pengeluaran` ditolak,
    baca daftar `users` ditolak, baca `users/{uid}` sendiri boleh, baca
    `barang` boleh, ubah peran sendiri ditolak;
  - operator: baca + buat `pengeluaran` boleh, hapus ditolak;
  - admin: baca + hapus `pengeluaran` boleh, baca daftar `users` boleh;
  - tanpa login: semua ditolak (`PERMISSION_DENIED`).
  Dokumen uji yang dibuat sudah dihapus (koleksi `pengeluaran` kembali kosong).

## Perbaikan setelah uji awal

- `5a8a367` — klik menu terlarang tidak lagi langsung di-redirect; kartu
  "Akses ditolak" tetap tampil sampai pengguna menekan "Kembali ke Dashboard"
  (redirect hanya saat peran akun berubah).
- `bdef7a5` — `pengeluaran` hanya bisa dibaca operator/admin; kasir tidak lagi
  punya izin baca koleksi biaya operasional.

## Yang belum diuji (butuh akun/data/perangkat nyata)

- Login bergantian tiga akun peran **lewat form password** (uji per peran sudah
  dilakukan lewat token Firebase; form login hanya diuji manual oleh pengguna).
- CRUD barang, pengeluaran, kategori, dan peran pada data nyata lewat aplikasi.
- Scanner USB dan kamera (isi tabel `UJI-BARKODE.md`).

## Checklist kriteria penerimaan

REV-001 (diuji 16 Des 2026 di build `feat/revisi-client`, login token Firebase
per peran, bukan form password)
- [x] Login dengan akun tiap peran berhasil — kasir@gmail.com, operator@gmail.com,
      admin@gmail.com/owner@biber.com; badge header menampilkan peran akun.
- [x] Menu hanya tampil sesuai izin peran — kasir: Dashboard, Kasir; operator:
      + Data Barang, Barang Masuk, Stok Opname, Biaya Operasional; admin: + Laporan
      Keuangan, Pengguna.
- [x] Akses langsung ke halaman terlarang ditolak — kasir klik "Kelola stok"
      menampilkan kartu "Akses ditolak" yang menetap (dicek pada 1,5 s dan 3,5 s)
      plus tombol "Kembali ke Dashboard".

REV-002
- [ ] Cari produk yang sudah ada, buka datanya, ubah dan simpan.
- [ ] Jumlah entri produk tidak bertambah setelah simpan.

REV-003
- [ ] Input tanggal, keterangan, dan nominal pengeluaran.
- [ ] Data tersimpan dan muncul di rekap periode yang tepat.

REV-004 (diuji 16 Des 2026 lewat halaman Laporan Keuangan akun admin)
- [x] Laporan menampilkan penjualan kotor, diskon, HPP, keuntungan kotor,
      biaya operasional, keuntungan bersih — data uji: omzet 5.000, HPP 3.600,
      operasional 10.000.
- [x] Keuntungan bersih = keuntungan kotor − biaya operasional — tampil
      "Keuntungan kotor Rp 1.400", "Biaya operasional (Rp 10.000)",
      "Keuntungan bersih -Rp 8.600".

REV-005
- [x] Kategori Sales tersedia untuk barang titipan (diverifikasi di kode).
- [x] Kategori Lainnya tetap dapat dipilih.

REV-006
- [ ] Pengguna dapat menambahkan nama kategori sendiri.
- [ ] Kategori itu dapat dipakai pada produk baru.

REV-007
- [ ] Barcode produk terdaftar dipindai di kasir.
- [ ] Barang yang benar masuk keranjang dan jumlah transaksi tercatat.

REV-008
- [ ] Uji barcode 1D dan QR/2D dengan perangkat yang sesuai.
- [ ] Catat format yang terbaca dan yang tidak didukung.

REV-009 — menunggu keputusan client (lihat kajian).
REV-010 — menunggu keputusan lingkup (lihat kajian).

## Langkah sebelum pengujian ulang

1. ~~Publish `firestore.rules`~~ — sudah dipublikasikan ke `biber-food`
   (16 Des 2026, `firebase deploy --only firestore:rules`).
2. Peran akun sudah terisi di `users/{uid}` (`admin@gmail.com` dan
   `owner@biber.com` = admin, `operator@gmail.com` = operator,
   `kasir@gmail.com` = kasir); akun baru otomatis tercatat sebagai Operator.
3. Siapkan barang dengan `barcode` terisi untuk uji scanner.
