# Revisi Client — Biber Food POS

> Sumber: `Laporan_Revisi.docx` (Template Masukan Client dan Revisi Aplikasi, mata kuliah Sistem Informasi Terapan, D4 TRPL).
> Dokumen ini adalah konversi ke Markdown agar mudah dibaca agent. Bagian bertanda **(tambahan)** bukan berasal dari client, melainkan konteks teknis dan saran implementasi yang ditambahkan.

## 0. Aturan kerja untuk agent

- Kerjakan **satu REV per langkah**, dan commit per REV (contoh pesan: `REV-002: edit produk dari Data Barang`).
- Masukan client adalah **usulan**. Jangan menambah fitur di luar item yang tertulis.
- Baca kode yang ada dulu. Jangan menimpa seluruh `main.jsx`; ubah bagian yang perlu saja.
- Semua penulisan ke Firestore lewat fungsi `tulis()` di `src/stokService.js` (cek internet, transaksi, kunci anti klik ganda).
- Collection baru butuh **Firestore Rules** baru. Tulis rules-nya di jawaban/PR supaya developer mem-publish manual di Firebase Console.
- Teks antarmuka dalam bahasa Indonesia.
- Jangan pernah meng-commit `serviceAccountKey.json` atau isi folder `seed/`.
- Kriteria penerimaan tiap item ditulis sebagai checklist. Centang hanya setelah diuji.

## 1. Identitas dan hasil presentasi

| Kolom | Isi |
|---|---|
| Nama aplikasi | Biber Food POS |
| Client / perusahaan | Kantin Biber |
| Nama client | Pak Dadan (Owner) |
| Kelompok | Erlangga (ketua), Azim, Akhyar |
| Presentasi | 18 November 2026, 14:00, Kantin Sekolah |
| Versi / build | Prototype |

Catatan dari transkrip demo: client menyatakan alur aplikasi secara umum sudah sesuai kebutuhan dan dapat digunakan, dengan beberapa tambahan fitur. Pernyataan saat demo itu **bukan** bukti UAT atau persetujuan penerimaan versi setelah revisi.

## 2. Konteks teknis proyek (tambahan)

- Stack: React + Vite + Firebase (Firestore, Auth email/password, Hosting). Situs: `biber-food.web.app`.
- Paket Firebase: Spark (gratis). Cloud Storage for Firebase **tidak tersedia** di Spark (wajib Blaze).
- File utama di `src/`: `main.jsx` (semua komponen: App, Dashboard, POS, Products, Incoming, Opname, Reports, Modal), `Login.jsx`, `stokService.js` (penulisan: penjualan, barang masuk, opname, barang baru), `laporan.js` (hitung dan hook baca laporan), `firebase.js`.
- Collection Firestore saat ini:
  - `barang/{kode}`: kode, nama, kategori, hargaModal, hargaJual, batasMinimal, stok, aktif.
  - `produkOlahan/{kode}`: belum dipakai di aplikasi.
  - `transaksi/{id}`: waktu, total, bayar, kembalian, metode, kasir, items (kode, nama, qty, hargaJual, hargaModal).
  - `pergerakanStok/{id}`: jenis masuk atau opname.
  - `ringkasanHarian/{yyyy-mm-dd}`: omzet, hpp, transaksi, item, jam, produk. Dashboard dan Laporan membaca ini (hemat kuota baca).
- Foto produk: file statis `public/img/produk/<kode>.webp`, diperbarui manual oleh developer.
- Dropdown peran (Operator/Kasir/Admin) di header masih manual dan belum terhubung ke akun login.

## 3. Register masukan

| ID | Modul | Jenis / Prioritas | Ringkasan | Status |
|---|---|---|---|---|
| REV-001 | Login dan hak akses | CHANGE / P2 Tinggi | Password berbeda untuk operator, kasir, admin; akses dibatasi sesuai peran | Diklarifikasi |
| REV-002 | Data Barang | CHANGE / P2 Tinggi | Pilih dan edit produk yang sudah ada tanpa membuat duplikat | Diklarifikasi |
| REV-003 | Biaya Operasional | NEW / P2 Tinggi | Catat pengeluaran di luar HPP (bensin, biaya ke pasar): keterangan, nominal, tanggal | Diklarifikasi |
| REV-004 | Laporan Keuangan | CHANGE / P2 Tinggi | Tampilkan total operasional dan keuntungan bersih | Diklarifikasi |
| REV-005 | Kategori Barang | CHANGE / P3 Sedang | Tambah kategori Sales (barang titipan); Lainnya tetap ada | Diklarifikasi |
| REV-006 | Kategori Barang | NEW / P3 Sedang | Pengguna bisa menambah atau mengetik kategori sendiri | Diklarifikasi |
| REV-007 | Kasir | NEW / P2 Tinggi | Uji dukungan scanner barcode untuk input transaksi cepat | Diklarifikasi |
| REV-008 | Barcode | NEW / P3 Sedang | Evaluasi barcode garis (1D) dan kode kotak (2D/QR) | Diklarifikasi |
| REV-009 | Gambar Produk | NEW / P3 Sedang | Evaluasi unggah/edit gambar dari antarmuka; saat ini manual oleh developer | Diklarifikasi |
| REV-010 | Manajemen Toko | NEW / P3 Sedang | Pilihan lebih dari satu toko/cabang (belum diimplementasikan) | Diklarifikasi |

Catatan dokumen: jenis dan prioritas adalah klasifikasi awal dari transkrip, bukan persetujuan final. PIC dan target belum ditentukan. REV-007 dan REV-008 butuh uji kompatibilitas **sebelum** scanner dibeli. Semua item bukan bug terkonfirmasi (severity tidak berlaku).

## 4. Detail per item

### REV-001 — Login dan hak akses
- **Jenis / area:** CHANGE / keamanan, akses
- **Masalah/permintaan:** Akun operator dan admin harus diproteksi password berbeda. Pada demo disebut peran operator, kasir, dan admin dengan akses berbeda, di alamat web yang sama.
- **Hasil yang diharapkan:** Akses sesuai peran; pengguna tanpa wewenang tidak dapat melihat atau mengubah fitur yang dibatasi.
- **Kriteria penerimaan:**
  - [ ] Login dengan akun tiap peran berhasil.
  - [ ] Menu hanya tampil sesuai izin peran.
  - [ ] Akses langsung ke halaman terlarang ditolak.
- **Langkah uji:** Buat akun uji operator, kasir, admin; login bergantian dan coba menu di luar kewenangan.
- **Analisis (dokumen):** Perlu pemeriksaan mekanisme login, peran, dan pembatasan akses di tiap halaman; detail implementasi belum diverifikasi.
- **Perlu konfirmasi client:** matriks hak akses (peran mana boleh membuka menu apa) belum ada di dokumen.
- **Saran implementasi (tambahan):**
  - Simpan peran di `users/{uid}` (`role`: operator, kasir, admin, plus `nama`). Baca peran setelah login.
  - Sembunyikan menu **dan** blokir render view yang terlarang (jangan hanya menyembunyikan menu).
  - Terapkan di Firestore Rules dengan memeriksa `users/{uid}.role`, supaya pembatasan berlaku di server.
  - Ganti dropdown peran manual di header dengan peran dari akun.

### REV-002 — Data Barang: edit produk yang sudah ada
- **Jenis / area:** CHANGE / fungsi, data
- **Masalah/permintaan:** Hasil pencarian produk yang sudah ada (contoh: Astor Mini) belum bisa diklik untuk diedit. Menambah produk bernama sama berpotensi membuat entri baru (duplikat).
- **Hasil yang diharapkan:** Produk yang ada dapat dipilih dan diedit langsung di Data Barang tanpa menambah produk duplikat.
- **Kriteria penerimaan:**
  - [ ] Cari produk yang sudah ada, buka datanya, ubah dan simpan.
  - [ ] Jumlah entri produk tidak bertambah setelah simpan.
- **Langkah uji:** Siapkan produk Astor Mini; cari, pilih, ubah satu atribut, simpan, periksa daftar produk.
- **Analisis (dokumen):** Perlu alur pemilihan produk untuk diedit dan pemeriksaan duplikasi; struktur data aktual belum diperiksa.
- **Saran implementasi (tambahan):**
  - Klik baris/kartu produk membuka modal edit yang terisi data lama; simpan dengan `update` ke dokumen `barang/{kode}` yang sama (bukan membuat ID baru).
  - Saat tambah barang, peringatkan bila nama sudah ada (bandingkan tanpa huruf besar-kecil) dan tawarkan "Edit yang ada".
  - Perubahan stok tetap lewat Barang Masuk atau Stok Opname, bukan dari form edit.
  - Tambahkan fungsi tulis (contoh `simpanEditBarang`) di `stokService.js` memakai `tulis()`.

### REV-003 — Biaya Operasional
- **Jenis / area:** NEW / fungsi, data
- **Masalah/permintaan:** Perhitungan keuangan belum memasukkan pengeluaran di luar harga pokok barang, misalnya bensin dan biaya ke pasar.
- **Hasil yang diharapkan:** Ada fitur input pengeluaran operasional berisi keterangan, nominal, dan tanggal; pengeluaran tercatat pada periode terkait.
- **Kriteria penerimaan:**
  - [ ] Input tanggal, keterangan, dan nominal pengeluaran.
  - [ ] Data tersimpan dan muncul di rekap periode yang tepat.
- **Langkah uji:** Buka menu pengeluaran; masukkan contoh bensin dan biaya pasar dengan tanggal serta nominal; simpan dan buka rekap.
- **Analisis (dokumen):** Perlu rancangan input, penyimpanan, dan rekap pengeluaran operasional; dampak teknis perlu ditinjau.
- **Saran implementasi (tambahan):**
  - Menu baru "Biaya Operasional" (tambah di `nav` dan view baru).
  - Collection `pengeluaran/{id}`: `tanggal` (yyyy-mm-dd), `keterangan`, `nominal` (bilangan bulat rupiah), `dibuatOleh`, `waktu`.
  - Dalam transaksi yang sama, `increment` field `operasional` di `ringkasanHarian/{tanggal}` supaya Laporan tetap membaca sedikit dokumen. Edit atau hapus pengeluaran harus menyesuaikan ringkasan.
  - Tambahkan `pengeluaran` ke Firestore Rules.

### REV-004 — Laporan Keuangan: keuntungan bersih
- **Jenis / area:** CHANGE / fungsi, data
- **Masalah/permintaan:** Laporan sudah menampilkan penjualan kotor, HPP, dan keuntungan kotor, tetapi belum memasukkan biaya operasional ke keuntungan bersih.
- **Hasil yang diharapkan:** Laporan menampilkan penjualan kotor, diskon, HPP, keuntungan kotor, biaya operasional, dan keuntungan bersih.
- **Kriteria penerimaan:**
  - [ ] Input penjualan dan pengeluaran operasional; laporan menampilkan semua komponen.
  - [ ] Keuntungan bersih = keuntungan kotor − biaya operasional. (Teks asli dokumen: "keuntungan bersih = keuntungan kotor operasional"; analisisnya menyebut biaya operasional **mengurangi** keuntungan kotor, jadi rumus di atas yang dipakai.)
- **Langkah uji:** Buat transaksi uji dan biaya operasional uji; buka laporan harian dan bandingkan total komponen.
- **Analisis (dokumen):** Perlu penyesuaian rumus dan tampilan laporan agar biaya operasional mengurangi keuntungan kotor.
- **Bergantung pada:** REV-003.
- **Saran implementasi (tambahan):** Di `Reports`, tambah baris "Biaya operasional" dan "Keuntungan bersih" pada kartu Rincian keuangan, serta kartu ringkasan; ambil `operasional` dari `ringkasanHarian` lewat `jumlahRingkasan` di `laporan.js`. Baris "Diskon" saat ini tetap Rp 0 (belum ada fitur diskon).

### REV-005 — Kategori Barang: tambah Sales
- **Jenis / area:** CHANGE / fungsi, data
- **Masalah/permintaan:** Pilihan jenis barang yang didemokan mencakup makanan, minuman, snack, dan gorengan; client meminta kategori **Sales** untuk barang titipan.
- **Hasil yang diharapkan:** Kategori Sales ditambahkan dan kategori Lainnya tetap tersedia.
- **Kriteria penerimaan:**
  - [ ] Kategori Sales tersedia untuk barang titipan.
  - [ ] Kategori Lainnya tetap dapat dipilih.
  - (Usulan, perlu dikonfirmasi client.)
- **Langkah uji:** Buka tambah barang; periksa pilihan kategori; simpan satu barang dengan kategori Sales.
- **Analisis (dokumen):** Perlu penambahan opsi Sales pada daftar kategori tanpa menghapus Lainnya.
- **Saran implementasi (tambahan):** Tambah "Sales" ke daftar kategori dan ke `getCategoryMeta` (ikon dan warna). Periksa data master: kemungkinan sudah ada barang berkategori Sales dari impor Excel.

### REV-006 — Kategori Barang: input kategori sendiri
- **Jenis / area:** NEW / fungsi, data
- **Masalah/permintaan:** Client meminta kategori Lainnya dapat diisi atau ditambah sendiri sesuai kebutuhan yang berkembang.
- **Hasil yang diharapkan:** Pengguna dapat mengetik atau menambah pilihan kategori barang sendiri.
- **Kriteria penerimaan:**
  - [ ] Pengguna dapat menambahkan nama kategori sendiri.
  - [ ] Kategori itu dapat dipakai pada produk baru.
- **Langkah uji:** Buka kategori Lainnya atau penambahan kategori; masukkan nama kategori uji; simpan dan pilih pada barang.
- **Analisis (dokumen):** Perlu mekanisme kategori kustom dan validasi nama kategori.
- **Saran implementasi (tambahan):** Simpan daftar kategori kustom di Firestore (misalnya dokumen `pengaturan/kategori`) supaya dibagi ke semua perangkat. Validasi: pangkas spasi, tidak boleh kosong, tidak boleh kembar (tanpa membedakan huruf besar-kecil), batasi panjang. Kategori tak dikenal memakai ikon dan warna bawaan.

### REV-007 — Kasir: pemindaian barcode
- **Jenis / area:** NEW / fungsi, kinerja, kompatibilitas
- **Masalah/permintaan:** Saat ramai, transaksi dimasukkan satu per satu dan dinilai lambat. Dukungan scanner belum diuji pada demo.
- **Hasil yang diharapkan:** Sistem mendukung pemindaian barang di kasir agar input penjualan lebih cepat; kompatibilitas perangkat diperiksa **sebelum** pembelian scanner.
- **Kriteria penerimaan:**
  - [ ] Barcode produk terdaftar dipindai di kasir.
  - [ ] Barang yang benar masuk keranjang dan jumlah transaksi tercatat.
- **Langkah uji:** Siapkan produk berkode dan pemindai kompatibel; pindai saat kasir aktif; periksa keranjang, transaksi, dan stok.
- **Analisis (dokumen):** Perlu uji kesesuaian aplikasi dengan scanner sebelum perangkat dibeli; kemungkinan perlu pemetaan kode produk.
- **Saran implementasi (tambahan):**
  - Tambah field `barcode` (teks) di `barang`, bisa diisi/dipindai dari form Data Barang. Bila produk tidak punya barcode pabrik, boleh memakai `kode` SKU.
  - Scanner USB umumnya bertindak seperti keyboard: mengetik digit lalu menekan Enter. Di halaman Kasir, tangkap input itu (misalnya `onKeyDown` pada input yang selalu fokus), cari barang dengan `barcode` yang sama, lalu panggil `addCart`. Tampilkan pesan bila barcode tidak ditemukan.
  - Pastikan pemindaian tidak mengetik ke kolom lain yang sedang fokus.

### REV-008 — Kasir: format barcode 1D dan 2D
- **Jenis / area:** NEW / kompatibilitas
- **Masalah/permintaan:** Client membahas scanner untuk kode garis dan kode kotak; tim belum memastikan dukungan kedua format.
- **Hasil yang diharapkan:** Jika memungkinkan, aplikasi dapat membaca kode garis (1D) dan kode kotak (2D); perlu verifikasi kompatibilitas.
- **Kriteria penerimaan:**
  - [ ] Uji barcode 1D dan QR/2D dengan perangkat yang sesuai.
  - [ ] Catat format yang terbaca dan yang tidak didukung.
- **Langkah uji:** Siapkan contoh barcode 1D dan 2D; pindai di kasir; catat hasil masing-masing.
- **Analisis (dokumen):** Perlu verifikasi kemampuan scanner dan aplikasi membaca kedua format; hasil belum diketahui.
- **Bergantung pada:** REV-007.
- **Saran implementasi (tambahan):** Kemampuan membaca 2D pada scanner USB ditentukan oleh perangkat kerasnya (butuh scanner 2D). Alternatif tanpa perangkat: baca lewat kamera di browser (API `BarcodeDetector` atau pustaka seperti ZXing). Buat tabel hasil uji: format (EAN-13, Code 128, QR) dan lulus/gagal.

### REV-009 — Gambar produk
- **Jenis / area:** NEW / fungsi, biaya
- **Masalah/permintaan:** Saat demo, gambar hanya bisa diperbarui manual lewat backend oleh pengembang. Opsi unggah lewat antarmuka disebut berpotensi memerlukan layanan berbayar.
- **Hasil yang diharapkan:** Pengguna dapat menambah atau mengubah gambar produk dari antarmuka; alternatif sementara adalah pembaruan manual berkala.
- **Kriteria penerimaan:**
  - [ ] Pengguna dapat memilih gambar produk dan melihatnya setelah penyimpanan (**jika** fitur unggah disepakati dan tersedia).
- **Langkah uji:** Buka form tambah/edit produk; pilih gambar uji; simpan dan muat ulang halaman untuk memastikan gambar tampil.
- **Analisis (dokumen):** Perlu kajian penyimpanan gambar, hak akses unggah, dan biaya; alternatif sementara pembaruan manual.
- **Status:** menunggu keputusan client soal biaya. Pembaruan manual sudah berjalan.
- **Saran implementasi (tambahan):** Pilihan yang pernah dikaji: (1) Firebase Storage, butuh paket Blaze; (2) simpan gambar kecil (±15–30 KB, WebP) langsung di field `foto` pada Firestore, tanpa biaya; (3) layanan eksternal dengan paket gratis seperti Cloudinary. Jangan mulai membangun sebelum client memilih.

### REV-010 — Manajemen toko (multi-toko)
- **Jenis / area:** NEW / fungsi, data, akses
- **Masalah/permintaan:** Client menanyakan pembukaan toko baru. Tim menjelaskan rencana pemilihan dua toko sudah terpikirkan tetapi belum diimplementasikan.
- **Hasil yang diharapkan:** Aplikasi dapat memilih dan mengelola toko yang berbeda.
- **Kriteria penerimaan:**
  - [ ] Pengguna dapat memilih toko berbeda.
  - [ ] Data transaksi dan stok tiap toko tidak tertukar.
- **Langkah uji:** Siapkan dua toko uji; pilih masing-masing; buat data/transaksi uji dan periksa pemisahan datanya.
- **Analisis (dokumen):** Perlu kajian pengelolaan toko dan pemisahan data per toko; fitur belum diterapkan saat demo.
- **Dampak besar:** menyentuh hampir semua collection dan Rules. Lakukan kajian dan konfirmasi lingkup sebelum mengerjakan.
- **Saran implementasi (tambahan):** Collection `toko/{tokoId}`; tambah `tokoId` pada `barang`, `transaksi`, `pergerakanStok`, `pengeluaran`, dan ID `ringkasanHarian` menjadi `{tokoId}_{tanggal}`. Pilihan toko aktif di sidebar (kotak "Outlet aktif" sudah ada sebagai tampilan). Rules membatasi akses per toko. Tentukan apakah tiap toko punya stok sendiri atau berbagi master barang.

## 5. Urutan pengerjaan yang disarankan (tambahan)

1. REV-002, REV-005, REV-006 — kecil dan independen.
2. REV-003 lalu REV-004 — keuangan (REV-004 bergantung pada REV-003).
3. REV-001 — peran dan hak akses (menyentuh Rules dan semua menu).
4. REV-007 lalu REV-008 — barcode, setelah uji perangkat.
5. REV-009 — setelah client memutuskan soal biaya.
6. REV-010 — terakhir; kajian dulu.

## 6. Bagian dokumen yang masih kosong

Bagian C (keputusan, estimasi, PIC, target, persetujuan), D (implementasi dan pengujian ulang), dan E (penerimaan versi) pada dokumen asli belum diisi. Bagian D/E diisi setelah implementasi. Total item masukan pada register: **10**.
