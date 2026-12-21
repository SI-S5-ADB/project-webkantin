# Kajian REV-009 & REV-010

Dua item ini tidak diimplementasikan karena dokumen revisi sendiri menandainya
belum siap dikerjakan: REV-009 "menunggu keputusan client soal biaya" dan
REV-010 "lakukan kajian dan konfirmasi lingkup sebelum mengerjakan". Isi di
bawah adalah bahan keputusan, bukan fitur yang sudah jadi.

## REV-009 — Gambar produk dari antarmuka

### Kondisi saat ini
- Foto produk adalah file statis `public/img/produk/<kode>.webp` yang diperbarui
  developer lalu di-deploy ulang; komponen `Foto` menampilkan emoji bila file
  tidak ada.
- Paket Firebase proyek: Spark (gratis). **Cloud Storage for Firebase tidak
  tersedia di Spark** — wajib Blaze.

### Pilihan

| Pilihan | Cara kerja | Biaya | Kelebihan | Kekurangan |
|---|---|---|---|---|
| 1. Firebase Storage | unggah file ke Storage, simpan URL di `barang/{kode}.fotoUrl` | butuh paket Blaze (bayar sesuai pemakaian; kuota gratis bulanan perlu dicek ulang di halaman harga Firebase) | kualitas penuh, tidak membebani dokumen Firestore | mengubah paket proyek, perlu aturan Storage, perlu kompresi di klien |
| 2. Gambar kecil di Firestore | simpan data URL WebP ±15–30 KB di field `barang/{kode}.foto` | tanpa biaya tambahan (di dalam kuota Spark) | tidak perlu layanan baru, satu transaksi bersama data barang | batas dokumen Firestore 1 MiB; base64 menambah ±33% ukuran; setiap baca daftar barang ikut membawa gambar (kuota baca/unduh naik) |
| 3. Layanan eksternal (mis. Cloudinary free tier) | unggah ke layanan, simpan URL | ada paket gratis, batas perlu dicek | tidak menyentuh paket Firebase | menambah akun & kredensial pihak ketiga, aturan unggah sendiri |

### Rekomendasi
- Kalau client setuju tanpa biaya: **pilihan 2** untuk foto kecil (produk kantin
  cukup 320–480 px WebP ±20 KB), dengan kompresi di browser sebelum disimpan dan
  validasi ukuran. Foto lama di `public/img` tetap dipakai sebagai cadangan.
- Kalau client ingin foto besar/kualitas penuh: **pilihan 1**, dan proyek pindah
  ke Blaze dengan pengawasan pemakaian.
- Pembaruan manual yang sekarang tetap jalan sampai keputusan diambil.

### Yang perlu diputuskan client
1. Boleh memakai foto kecil (≤30 KB) atau butuh kualitas penuh?
2. Siapa yang boleh mengunggah foto: admin saja atau operator juga?

### Kriteria penerimaan (dari dokumen, belum dicentang)
- [ ] Pengguna dapat memilih gambar produk dan melihatnya setelah penyimpanan
      (berlaku **jika** fitur unggah disepakati).

## REV-010 — Multi-toko

### Dampak
Menyentuh hampir semua collection, ID dokumen ringkasan, seluruh query laporan,
dan Firestore Rules. Dokumen revisi menandainya "dampak besar".

### Rancangan data yang disarankan
- Collection baru `toko/{tokoId}`: `nama`, `alamat`, `aktif`.
- Tambah `tokoId` pada `barang`, `transaksi`, `pergerakanStok`, `pengeluaran`.
- ID `ringkasanHarian` menjadi `{tokoId}_{tanggal}` (field `tanggal` tetap ada
  untuk query rentang).
- Dokumen `users/{uid}` mendapat `tokoId` (atau daftar `tokoIds`) untuk membatasi
  akses per outlet.
- Pilihan "Outlet aktif" di sidebar (sekarang hanya tampilan) menjadi pemilih
  toko yang menyimpan pilihan di localStorage dan dipakai semua query.

### Pekerjaan
1. Skema + migrasi data lama: isi `tokoId` default pada semua dokumen yang ada
   dan ganti ID `ringkasanHarian` (butuh skrip sekali jalan, bukan dari UI).
2. Semua query baca/tulis difilter `tokoId` (barang, transaksi, pergerakan,
   pengeluaran, ringkasan) + composite index baru di `firestore.indexes.json`.
3. Rules: akses hanya untuk toko yang tercantum di `users/{uid}`; admin bisa
   lintas toko.
4. UI: pemilih outlet, judul halaman ikut outlet, halaman pengelolaan toko.
5. Uji pemisahan data: dua toko uji, transaksi dan stok tidak boleh tercampur.

### Yang perlu diputuskan client
1. Tiap toko punya **stok sendiri** atau berbagi master barang dengan stok per
   toko? (mempengaruhi struktur `barang`)
2. Harga jual boleh berbeda per toko?
3. Apakah laporan butuh tampilan gabungan semua toko?
4. Siapa yang boleh membuka lebih dari satu toko (admin saja)?

### Kriteria penerimaan (dari dokumen, belum dicentang)
- [ ] Pengguna dapat memilih toko berbeda.
- [ ] Data transaksi dan stok tiap toko tidak tertukar.

## Catatan status

Implementasi REV-001 sampai REV-008 ada di branch `feat/revisi-client`. Item
REV-009 dan REV-010 menunggu keputusan client di atas sebelum dibangun.
