# Laporan Implementasi Revisi Client

Isi Bagian D (implementasi dan pengujian ulang) untuk 10 item masukan pada
`revisi-client.md`. Kriteria penerimaan dicentang **hanya** bila sudah diuji.

## Rekapitulasi

| REV | Status | Commit | File utama |
|---|---|---|---|
| REV-001 | Selesai implementasi, menunggu uji akun nyata | `17cd955` | `src/peran.js`, `src/main.jsx`, `src/stokService.js`, `firestore.rules` |
| REV-002 | Selesai implementasi dan diuji di produksi | `12d2f07` | `src/main.jsx`, `src/stokService.js` |
| REV-003 | Selesai implementasi dan diuji di produksi | `9396424` | `src/pengeluaran.js`, `src/stokService.js`, `src/main.jsx` |
| REV-004 | Selesai implementasi, menunggu uji data nyata | `e4af9e3` | `src/laporan.js`, `src/main.jsx` |
| REV-005 | Selesai implementasi | `6e244ed` | `src/kategori.js` |
| REV-006 | Selesai implementasi dan diuji di produksi | `fe75997` | `src/kategori.js`, `src/main.jsx`, `src/stokService.js` |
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

## Uji di produksi — https://biber-food.web.app (20 Des 2026)

Build yang diuji identik dengan hasil build lokal (hash `assets/index-B65c-Noi.js`
sama: `117dcacc…90a19c9`), jadi ini build `feat/revisi-client` terakhir, bukan
build lama. Login memakai akun `owner@biber.com` (peran `admin`).

- Kredensial `owner@biber.com` / `[dihapus]` diverifikasi lewat endpoint
  Identity Toolkit (`accounts:signInWithPassword`) — endpoint yang sama dipakai
  form login; hasil HTTP 200, uid `vwibogf6aVVh0ss6j3A3qKANcR93`. Sesi di
  browser disuntik dari token itu, bukan dari isian form.
- Header menampilkan badge "Admin", sidebar 8 menu (Dashboard, Kasir,
  Data Barang, Barang Masuk, Stok Opname, Biaya Operasional, Laporan Keuangan,
  Pengguna) + Pengaturan.
- REV-002: cari "ASTOR mini" (SKU-001), buka modal edit (data terisi: harga
  beli 1.800, jual 2.500, min 5, satuan pcs, kategori Snack), ubah harga jual
  2.500 → 3.000, simpan. Toast "Perubahan barang berhasil disimpan", tabel
  langsung berubah, `barang/SKU-001.hargaJual` = 3.000, `updatedAt` ikut
  berubah, jumlah dokumen `barang` tetap 138 (tidak ada duplikat). Nilai
  dikembalikan ke 2.500 setelah uji.
- REV-003: isi tanggal 20 Des 2026, keterangan, nominal 15.000 pada form
  Biaya Operasional → tersimpan (dicatat oleh `owner@biber.com`), rekap
  Bulanan 2 catatan/25.000, Harian 1 catatan/15.000, Mingguan dan Tahunan
  2 catatan/25.000. Halaman Laporan (periode harian) ikut menampilkan
  "Biaya operasional (Rp 15.000)" dan bersih -Rp 15.000. Catatan uji dihapus
  lewat tombol hapus (konfirmasi tampil, data hilang, rekap balik 1/10.000).
- REV-006: di modal Tambah barang, isi "Uji QA" → tombol "Tambah kategori" →
  toast "Kategori Uji QA ditambahkan", opsi muncul dan otomatis terpilih.
  Barang uji (kategori Uji QA) tersimpan (`SKU-179…`), dan setelah reload
  halaman kategori "Uji QA" masih ada di dropdown (tersimpan di
  `pengaturan/kategori`). Barang uji dan dokumen `pengaturan/kategori` sudah
  dihapus; `barang` kembali 138 dokumen, `pengeluaran` 1 dokumen.
- Tidak ada error console di semua langkah (`window.__qa_errors` kosong).

Temuan tambahan saat uji produksi: `index.html` tidak punya `<head>` sama sekali
(tanpa `<!doctype>`, `lang`, `charset`, `<title>`, dan `meta viewport`). Akibat
yang terukur: di layar HP 390 px, `window.innerWidth` = 980 sehingga semua
aturan `@media(max-width:700px)` di `style.css` mati dan aplikasi tampil
diperkecil seperti desktop. Setelah `meta viewport` ditambahkan,
`innerWidth` = 390, sidebar tersembunyi, tombol menu HP muncul, dan
`scrollWidth` = 390 (tidak ada geser horizontal). Perbaikan: `1629e74`
(`index.html` + `public/favicon.svg`). Sudah dideploy ulang ke hosting
(`firebase deploy --only hosting`, 20 Des 2026) dan diverifikasi di
`https://biber-food.web.app` dengan emulasi layar 390×844: `lang` = id,
`meta viewport` ada, `innerWidth` 390, `scrollWidth` 390, sidebar
`display:none`, tombol menu HP `flex`, halaman Kasir satu kolom dengan grid
produk 2 kolom (138 barang), dan tabel Data Barang menggeser di dalam kartu
(674 px di kartu 352 px) tanpa menggeser halaman. Hash `assets/index-B65c-Noi.js`
tetap sama karena yang berubah hanya `index.html`.

Catatan anomali `transaksi` kosong: `ringkasanHarian` (18 Nov, 19 Nov, 16 Des)
berisi omzet/transaksi, tetapi koleksi `transaksi` 0 dokumen. `seed/seed.mjs`
tidak menyentuh `transaksi` maupun `ringkasanHarian`; yang bisa mengosongkan
`transaksi` adalah `seed/hapus.mjs` (`--koleksi=transaksi --hapus`). Jadi
ringkasan adalah sisa penjualan nyata yang dokumen transaksinya sudah dihapus,
bukan bug aplikasi — dampaknya hanya daftar "Transaksi terbaru" di Laporan
kosong sampai ada penjualan baru.

## Pendaftaran akun, persetujuan admin, dan lupa kata sandi (20 Des 2026)

Di luar daftar 10 revisi client, atas permintaan pemilik aplikasi:

- Halaman **Daftar** (nama, email, kata sandi) di `Login.jsx`. Pendaftaran
  memakai `createUserWithEmailAndPassword` + `updateProfile` (nama tampil) lalu
  `daftarkanPengguna` menulis `users/{uid}` dengan `role: "menunggu"`.
- Peran baru `menunggu`: tidak punya menu (`IZIN_MENU.menunggu = []`) dan
  aplikasi hanya menampilkan halaman "Menunggu persetujuan admin" (nama, email,
  tombol Keluar, dan "Periksa status sekarang"). Halaman memeriksa ulang tiap
  20 detik, jadi setelah admin menyetujui akun langsung masuk tanpa reload.
  Peran kosong/tak dikenal juga diperlakukan sebagai `menunggu`.
- Menu **Pengguna**: akun `menunggu` tampil dengan badge "Menunggu" dan tombol
  **Setujui**; admin memilih peran (default Operator) lalu menyimpan. Jumlah
  akun menunggu tampil di subjudul halaman.
- Tombol **Keluar** ditambahkan di header (ikon gembok keluar) selain tombol
  Keluar yang sudah ada di sidebar dan di halaman tunggu.
- **Lupa kata sandi**: tautan di halaman masuk mengirim email pengaturan ulang
  (`sendPasswordResetEmail`) dan menampilkan pesan konfirmasi.
- `firestore.rules`:
  - `users` create hanya boleh `role == 'menunggu'` dan `email` sama dengan
    email token; update/delete tetap hanya admin;
  - semua `allow read: if masuk()` di luar `users` diganti `staf()`
    (admin/operator/kasir): `barang`, `transaksi`, `pergerakanStok`,
    `ringkasanHarian`, `pengaturan`;
  - `pengeluaran` tidak dilonggarkan: baca/tulis tetap operator+admin, hapus
    admin.

Bukti uji (build produksi setelah deploy rules + hosting):
- Daftar lewat form: akun `qa.daftar…` dibuat, `users/{uid}` = `role menunggu`,
  aplikasi menampilkan halaman tunggu.
- Rules per peran (REST dengan token tiap akun): `menunggu` ditolak di
  `barang`, `transaksi`, `pengeluaran`, `pengaturan` (403) tetapi boleh membaca
  `users/{uid}` sendiri; `kasir` boleh `barang/transaksi/ringkasanHarian/
  pergerakanStok/pengaturan`, tetap **ditolak** di `pengeluaran` dan `users`;
  `operator` boleh `pengeluaran`, ditolak di `users`; `admin` boleh semuanya.
- Create `users` dengan role `operator`/`kasir`/`admin` atau email tidak cocok
  token ditolak 403; role `menunggu` dengan email cocok diterima (200).
- Persetujuan lewat UI: akun menunggu → badge "Menunggu" → pilih Kasir →
  Setujui → `users/{uid}.role` = `kasir`, dan akun itu masuk dengan badge
  Kasir serta menu Dashboard + Kasir saja.
- Uji polling: akun `qa.poll…` di halaman tunggu, disetujui sebagai Operator
  dari sesi admin lain, lalu halaman berubah sendiri jadi dashboard Operator
  (menu 6, tanpa Laporan & Pengguna) tanpa reload.
- Lupa kata sandi mengirim tautan untuk akun uji dan menampilkan pesan sukses.
- Tidak ada error console di semua langkah.
- Akun uji `qa.daftar…`, `qa.rules…`, `qa.poll…` beserta dokumen `users`-nya
  sudah dihapus; `users` kembali 4 akun (admin, operator, kasir, owner).

## Lonceng notifikasi header (20 Des 2026)

Ikon lonceng di header sekarang tombol dropdown (`Lonceng` di `main.jsx`,
data di `src/notifikasi.js`):

- **Stok menipis/habis** (semua peran): ringkasan angka "N barang stok habis"
  (atau "N barang stok menipis") + 5 barang teratas yang paling kritis.
  Dihitung dari daftar `barang` yang sudah dimuat App — tanpa query baru.
- **Akun menunggu persetujuan** (hanya admin): jumlah akun ber-role `menunggu`
  dari daftar `users` yang sudah dimuat untuk menu Pengguna; query `users`
  memang hanya dijalankan saat peran admin (rules: baca daftar users = admin).
- **Barang masuk belum diproses** (hanya admin/operator): query
  `pergerakanStok` dengan `diproses == false`, dibatasi 50 dokumen, tanpa
  index tambahan; kasir tidak menjalankan query ini dan rules juga menolak
  baca `pergerakanStok` untuk kasir.
- Klik item pindah halaman (stok → Data Barang, atau Dashboard untuk kasir
  yang tidak berhak membuka Data Barang; akun → Pengguna; barang masuk →
  Barang Masuk). Panel menutup saat item diklik, klik di luar, atau Escape.
- Titik merah hanya tampil bila ada minimal satu peringatan.
- Status "diproses": `simpanBarangMasuk` menulis `diproses: false`; halaman
  Barang Masuk punya tabel "Menunggu diproses" dengan tombol **Tandai
  diproses** / **Tandai semua** (`tandaiBarangMasukDiproses`, satu transaksi).
  Dokumen lama tanpa field `diproses` dianggap sudah diproses (tidak ikut
  dihitung), jadi data lama tidak membanjiri lonceng.
- Badge angka pada menu Barang Masuk tidak lagi hardcode `3`; mengikuti jumlah
  barang masuk yang belum diproses.

Bukti uji (prod build, emulasi desktop; data uji disiapkan lalu dihapus):
- Admin: titik merah tampil, panel berisi 3 item — "135 barang stok habis" +
  5 nama teratas, "1 akun menunggu persetujuan", "2 barang masuk belum
  diproses". Klik item stok → halaman Data Barang dan panel tertutup; klik di
  luar dan Escape juga menutup.
- Kasir: panel hanya berisi peringatan stok (tanpa akun/barang masuk), tidak
  ada error console (tidak ada query users/pergerakanStok yang ditolak).
  Klik item stok masuk ke Dashboard, bukan "Akses ditolak" — celah ini ketemu
  saat uji dan sudah diperbaiki.
- Operator: panel berisi stok + "1 barang masuk belum diproses", tanpa item
  akun; menandai diproses dari halaman Barang Masuk berhasil (toast, tabel
  kosong, item lonceng hilang).
- Tandai satu per dokumen dan "Tandai semua" sama-sama menurunkan angka di
  tabel dan lonceng (2 → 1 → 0).
- `firestore.rules`: baca `pergerakanStok` dipersempit ke admin/operator
  (sebelumnya termasuk kasir); tidak ada perubahan izin lain.
- Dokumen uji (`pergerakanStok` qa-masuk-*) dan akun uji `qa-pending` sudah
  dihapus.

## Masuk dengan Google (20 Des 2026)

- Tombol **Masuk dengan Google** di `Login.jsx`, di bawah tombol Masuk dengan
  pemisah "atau"; hanya tampil pada mode masuk (bukan Daftar/Lupa sandi).
  Memakai `GoogleAuthProvider` + `signInWithPopup`, dengan
  `prompt: 'select_account'` supaya pengguna bisa memilih akun.
- Login pertama: `cred.user` → `daftarkanPengguna({ uid, email, nama })` menulis
  `users/{uid}` dengan role `menunggu`, nama dari `displayName` Google dan
  email dari akun Google. Bila dokumen gagal ditulis, `usePeran` di
  `main.jsx` membuatnya lagi saat aplikasi dimuat.
- Alur sesudahnya sama: halaman "Menunggu persetujuan admin" sampai admin
  memilih peran di menu Pengguna. Admin yang menekan tombol ini langsung masuk
  dengan perannya sendiri (dokumen tidak ditimpa).
- `firestore.rules` **tidak diubah**: aturan `users` create (role `menunggu`,
  email = email token) sudah cukup untuk akun Google.
- Pesan error bahasa Indonesia:
  - popup ditutup pengguna (`auth/popup-closed-by-user`,
    `auth/cancelled-popup-request`) → "Jendela masuk Google ditutup. Coba lagi
    bila ingin memakai akun Google";
  - popup diblokir (`auth/popup-blocked`) → "…diblokir browser. Izinkan popup
    untuk situs ini, lalu coba lagi";
  - email sudah terdaftar dengan metode lain
    (`auth/account-exists-with-different-credential`) → "Email <email> sudah
    terdaftar dengan kata sandi…" (email diambil dari `err.customData.email`);
  - provider belum aktif (`auth/operation-not-allowed`) dan domain belum
    diizinkan (`auth/unauthorized-domain`) juga punya pesan sendiri.

Bukti uji:
- Provider `google.com` aktif di project `biber-food` (probe REST
  `accounts:signInWithIdp` dengan token bohong dijawab `INVALID_IDP_RESPONSE`,
  bukan `OPERATION_NOT_ALLOWED`).
- Halaman masuk produksi menampilkan urutan: Masuk → "atau" → Masuk dengan
  Google → tautan Daftar/Lupa sandi; tidak ada error console.
- Klik tombol di browser otomasi (popup selalu diblokir di mode headless)
  memunculkan pesan "Jendela masuk Google diblokir browser…" — jalur error
  `auth/popup-blocked` terbukti sampai layar.
- **Belum diuji**: login Google sungguhan (butuh akun Google dan popup nyata);
  jalur `popup-closed-by-user` dan `account-exists-with-different-credential`
  baru terverifikasi lewat pemetaan kode.

## Fallback redirect bila popup Google diblokir (22 Des 2026)

- `Login.jsx`: `GoogleAuthProvider` dibuat sebelum `try`, dan
  `signInWithPopup` dipanggil **langsung** di handler klik tanpa `await`
  sebelumnya, jadi browser masih menganggapnya tindakan pengguna.
- Bila popup diblokir (`auth/popup-blocked`), alur berlanjut dengan
  `signInWithRedirect` halaman penuh dan pesan "Jendela masuk Google diblokir
  browser. Mengalihkan ke halaman masuk Google…". Galat redirect tampil di
  form masuk.
- `main.jsx`: `getRedirectResult` diproses sekali saat aplikasi dimuat —
  `hasil.user` dicatat lewat `catatPenggunaGoogle` (fungsi yang sama dengan
  jalur popup, role `menunggu`), dan galatnya diteruskan sebagai prop
  `galatAwal` ke `Login` supaya pesan (mis. email sudah terdaftar dengan kata
  sandi) langsung terlihat.
- `pesanGalatGoogle` dipakai kedua jalur; kasus
  `account-exists-with-different-credential` menyertakan alamat email dari
  `err.customData.email`.
- `firestore.rules` tidak diubah.

Bukti uji (produksi `https://biber-food.web.app`):
- Bundle produksi `index-CxvbfrDg.js` identik dengan `dist` lokal
  (sha256 `4b2110d534…`), dan berisi kode fallback redirect.
- Klik "Masuk dengan Google" di browser otomasi (popup selalu diblokir di
  headless) → halaman berpindah ke
  `accounts.google.com/v3/signin/identifier?...&context_uri=https%3A%2F%2Fbiber-food.web.app`
  — jalur `auth/popup-blocked` → `signInWithRedirect` terbukti jalan di domain
  produksi.
- Kembali ke `https://biber-food.web.app/`: halaman masuk tampil normal tanpa
  pesan galat, jadi `getRedirectResult` tanpa hasil tidak mengganggu aplikasi.
- Diuji juga di `127.0.0.1:5288`: popup diblokir, lalu redirect ditolak
  `auth/unauthorized-domain` (domain lokal memang tidak didaftarkan) — uji
  fallback harus di domain produksi.
- **Belum diuji**: penyelesaian login Google sungguhan sampai halaman
  "Menunggu persetujuan admin" (butuh akun Google dan browser biasa).

## Panel lonceng di layar HP (< 640px, 22 Des 2026)

- `style.css`: satu blok `@media(max-width:639.98px)` — `.notif-panel` jadi
  `position: fixed; left/right: 12px; top: 84px; width: auto; max-width: none;
  max-height: 70vh; overflow-y: auto` (top 84 = header 76px di breakpoint
  `max-width:700px` + 8px).
- Item di HP: `min-height: 44px`, teks `b`/`small` kembali wrap
  (`white-space: normal`), jadi tidak ada lagi ellipsis/teks terpotong.
- Layar ≥ 640px tidak berubah: `.notif-panel` tetap `position: absolute`,
  `right: 0; top: 38px; width: 330px`.
- Tidak ada perubahan pada `main.jsx`/markup — hanya CSS.

Bukti uji (diukur di produksi `https://biber-food.web.app` sesi admin, dan di
build lokal):
- 360px: panel `position: fixed`, left 12 / right 348, top 84 (header 76),
  lebar 336 (= 360 − 24), `max-height` 518px (70% dari 740), item 127px,
  `min-height` 44px, 0 elemen teks terpotong, `scrollWidth` halaman 360 =
  viewport 360.
- 390px: left 12 / right 378, top 84, lebar 366 (= 390 − 24), `max-height`
  590,8px (70% dari 844), 0 teks terpotong, `scrollWidth` 390 = viewport.
- Luapan: item digandakan sampai melebihi 70vh → tinggi panel berhenti di
  590,8px, `overflow-y: auto`, `scrollTop` bisa digeser (0 → 200), halaman
  tetap tanpa scroll horizontal.
- 641px: kembali ke perilaku lama (`position: absolute`, lebar 330, top 63 di
  viewport = 38 di dalam header), tanpa scroll horizontal.
- Semua halaman (Dashboard, Kasir, Data Barang, Barang Masuk, Stok Opname,
  Biaya Operasional, Laporan Keuangan, Pengguna) di lebar 360px:
  `scrollWidth` = 360, tidak ada scroll horizontal.

## Tampilan halaman masuk dengan logo (22 Des 2026)

- Aset di `public/img/` (semua dari JPG sumber, latar merah dibiarkan apa
  adanya, tanpa PNG transparan):
  - `logo-biber.jpg` — dari `logobiber2.jpg`, 150×150 (ukuran asli, tidak
    diperbesar; batas 600px tidak terlampaui), JPEG progresif 7,1 KB.
  - `logo-biber-wide.jpg` — dari `logobiber.jpg`, 150×76: bilah hitam
    letterbox ekspor (37px atas/bawah) dipangkas; latar merah logo tidak
    disentuh. JPEG progresif 5,8 KB.
  - `logo-b.jpg` — potongan huruf "B" dari `logobiber2.jpg` tepat 40×40
    (tanpa penskalaan), latar merah diambil dari median piksel merah gambar.
- `Login.jsx`: emoji 🏪 dihapus; di atas form ada logo persegi 96px
  (`border-radius: 16px` = rounded-2xl) dengan bayangan lembut
  `0 10px 22px rgba(0,0,0,.16)`.
- Desktop: kartu dua kolom 960px (480/480) — kiri form, kanan panel merah
  `#D32F2F` berisi logo lebar (ditampilkan 150px, ukuran asli), slogan
  "Kelola kantin lebih mudah", dan 3 poin: Kasir cepat, Stok terpantau,
  Laporan otomatis.
- HP (< 768px): panel kanan `display: none`, kartu satu kolom maks 400px.
- Sidebar: `brandmark` diganti `<img src="/img/logo-b.jpg">` 40×40
  (`border-radius: 12px`), menggantikan kotak oranye berisi huruf "B".
- Warna tombol (`#d68c55`), tautan, dan sidebar aplikasi tidak diubah; tidak
  ada library baru (ikon centang memakai `lucide-react` yang sudah dipakai).

Bukti uji (build lokal + produksi `https://biber-food.web.app`):
- 360px: kartu 328×501 satu kolom, panel 0px (`display: none`), logo 96×96
  radius 16px + bayangan, emoji tidak ada, `scrollWidth` 360 = viewport.
- 1440px: kartu 960×521, kolom `480px 480px`, panel 480px dengan latar
  `rgb(211, 47, 47)`, logo lebar tampil 150×76 (natural 150×76, tidak
  diperbesar).
- 767px: panel `display: none` (kartu 400px); 768px: panel tampil 368px
  (dua kolom 368/368). Batas 768px berfungsi.
- Mode Daftar dan Lupa kata sandi tetap memakai logo yang sama; di mode Lupa
  hanya ada input email + tombol Kirim tautan, tanpa error.
- Sidebar: `<img>` 40×40, natural 40×40 (tanpa upscale), radius 12px; di
  sidebar ringkas 900px (lebar 70px) ikon tetap 40×40.
- Ketiga file gambar di produksi dijawab HTTP 200 dengan ukuran 7.080,
  5.759, dan 1.499 byte.

## Warna merek merah + logo sidebar (22 Des 2026)

- Warna merek kini satu set token di `:root` `src/style.css`:
  `--merah:#c62828` (diambil dari keluarga merah `logobiber2.jpg`),
  `--merah-tua:#8e1b1b`, `--merah-lembut:#fdecec`, `--merah-garis:#f3c9c9`.
  Tidak ada lagi hex merek yang ditulis langsung di komponen; `Login.jsx` dan
  `main.jsx` memakai `var(--merah)` / `var(--merah-tua)` / `var(--merah-lembut)`.
- Diterapkan ke: tombol utama (`--primary`, `.pay`, tombol Masuk/Daftar/Kirim
  tautan), menu sidebar aktif (latar `--merah-lembut` + teks `--merah-tua`),
  badge peran, link (`.link`, `.edit-btn:hover`, tautan login), fokus input
  (`outline-color: var(--merah)`, plus `:focus` di form masuk), chip terpilih,
  periode laporan terpilih, avatar, bar "omzet" di grafik, panel kanan login.
- Semantik **tidak** berubah: hijau tetap `--green` untuk Tersedia,
  kembalian, untung, laba bersih, dan teks positif; peringatan memakai
  `--peringatan:#a63c22` + `--peringatan-bg`, nuansa lebih kecokelatan
  daripada merah merek, dipakai untuk error, stok habis, tombol hapus, dan
  semua tempat itu sudah punya ikon (AlertTriangle/Trash2).
- Warna hangat lama dibuang: `#ec704b` (oranye), `#d68c55` (tombol login),
  `#b06b38` (link), `#214e3b` (toast), `#95bca5` (fokus input), `#f2f7f2`,
  `#edf5ef`, `#fff7ee`, `#e5d5c5`, `#d32f2f`. Toast jadi netral `#202723`
  karena isinya campuran sukses dan gagal.
- Teks abu `--muted` digelapkan ke `#6d6d6d`, `#999` di komponen diganti
  `var(--muted)`, dan hijau status `#367d59` → `#2f6f4e` supaya lolos AA.

Logo sidebar:
- Sidebar penuh (>1000px): `public/img/logo-biber-wide.jpg` 150×76 (ukuran
  asli, `max-width:180px`, `border-radius:12px`). Teks lama "Biber FOOD /
  POINT OF SALE" dihapus dari markup.
- Sidebar lipat (≤1000px), header HP (≤700px): `public/img/logo-biber.jpg`
  40×40 `border-radius:12px`.
- Header HP: logo ditaruh di samping tombol menu. Agar tidak merusak layout
  360px: crumb disembunyikan, `h1` 15px, emoji sapaan `.wave` disembunyikan,
  badge peran dikecilkan (10px), `header-title` `flex:1; min-width:0`.
- Favicon dari `logo-biber.jpg`: `favicon-32.png`, `favicon-16.png`,
  `apple-touch-icon.png` (150×150); `public/favicon.svg` (lama, hijau)
  dihapus dan `index.html` menunjuk PNG. `public/img/logo-b.jpg` dihapus
  karena sudah tidak dipakai.

Bukti uji (produksi `https://biber-food.web.app`, sesi admin, lebar 1440px):
- Kontras otomatis (WCAG AA, ambang 4,5:1 teks normal / 3:1 teks besar) pada
  Dashboard, Kasir, Data Barang, Barang Masuk, Stok Opname, Biaya Operasional,
  Laporan Keuangan, Pengguna, Login, Daftar, Lupa sandi: **0 pelanggaran**.
- Pasangan kunci: putih di `#c62828` 5,62:1; `#8e1b1b` di `#fdecec` 7,92:1;
  `#8e1b1b` di putih 9,04:1; `#a63c22` di putih 6,38:1 dan di `#fcede7`
  5,59:1; hijau `#2f6f4e` di `#e9f5ed` 5,35:1; hijau `#1f6549` di `#eff7f1`
  6,38:1.
- Pemindaian warna lama (`#ec704b`, `#d68c55`, `#b06b38`, `#214e3b`,
  `#95bca5`, `#f2f7f2`, `#edf5ef`, `#d32f2f`) di seluruh halaman:
  **0 elemen** memakai warna itu (diperiksa dari computed style).
- Nilai terukur: menu aktif `rgb(253,236,236)` / `rgb(142,27,27)`; badge peran
  sama; `.primary` dan `.pay` `rgb(198,40,40)` dengan teks putih; harga
  `rgb(142,27,27)`; kembalian `rgb(31,101,73)`; status Tersedia
  `rgb(47,111,78)` di `rgb(233,245,237)`; status menipis `rgb(166,60,34)` di
  `rgb(252,237,231)`; legend omzet merah, laba hijau; fokus input modal merah.
- Sidebar 1440px: logo lebar 150×76 (natural 150×76), di dalam sidebar 258px,
  teks brand kosong. Sidebar 900px: logo lebar `display:none`, logo persegi
  40×40 tampil (natural 150). Header 360px: tinggi 76px, logo 40×40, judul
  dua baris 39px, tidak menumpuk aksi, `scrollWidth` 360 = viewport.
- Favicon produksi: `favicon-32.png` 2.525 B, `favicon-16.png` 686 B,
  `apple-touch-icon.png` 42.683 B, semuanya HTTP 200 `image/png`.

## Performa halaman login (Lighthouse mobile, 22 Des 2026)

Sasaran: skor 74 → tanpa mengubah fitur. Diukur dengan Lighthouse 12.8.2
mobile (simulated throttling) ke `https://biber-food.web.app/`, 3 kali jalan
diambil median.

| Metrik | Sebelum | Sesudah (median 3×) |
|---|---|---|
| Skor performa | 73 | **94** (94 / 98 / 86) |
| FCP | 2,5 s | 1,9 s |
| LCP | 4,6 s | 2,2 s |
| TBT | 270 ms | 176 ms |
| CLS | 0 | 0 |
| Total byte | 437 KiB | 321 KiB |

Yang diubah:
- `firebase.json`: `Cache-Control: public, max-age=31536000, immutable` untuk
  `/assets/**` dan `/fonts/**`, `no-cache` untuk `/` dan `/index.html`, 7 hari
  untuk gambar (`**/*.@(jpg|jpeg|png|webp|svg)`).
- `index.html`: preload logo (`as=image`, `fetchpriority=high`),
  preload dua font woff2, dan font tidak lagi dari Google Fonts.
- Font di-host sendiri: `public/fonts/dm-sans-latin.woff2` (variable 400–700,
  36,9 KB) dan `plus-jakarta-sans-latin.woff2` (variable 700–800, 27,3 KB),
  `@font-face` di `style.css` dengan `font-display: swap` dan subset latin.
  `@import` Google Fonts dihapus — ini menghilangkan stylesheet render-blocking
  (~450–860 ms) dan dua preconnect lintas origin.
- `src/main.jsx` jadi titik masuk ringan: hanya sesi Firebase + `Login`.
  `App` (shell) dimuat `React.lazy` → `src/App.jsx`.
- Halaman dipisah ke `src/pages/*` (dashboard, pos, products, incoming, opname,
  expenses, reports, users) dan dimuat `React.lazy` + `Suspense` saat menu
  dibuka. Helper bersama (`format`, `Foto`, `Modal`, `Stat`, `dibanding`,
  `persen`) pindah ke `src/ui.jsx`.
- `src/db.js` memisahkan Firestore dari `src/firebase.js` (auth saja), dan
  `Login` mengambil `stokService` secara dinamis saat benar-benar mendaftar —
  jadi SDK Firestore (461,94 kB) **tidak** diunduh di halaman login.
- `vite.config.js`: `manualChunks` memisahkan `firebase-app`,
  `firebase-auth`, `firebase-firestore`, dan `react`.
- `GoogleAuthProvider`/`signInWithPopup` tidak lagi diimpor statis: referensi
  modul `firebase/auth` disiapkan sekali saat modul Login dimuat, lalu tombol
  Google memakai referensi itu sehingga `signInWithPopup` tetap dipanggil
  sinkron di handler klik (syarat popup tidak diblokir).
- `getRedirectResult` ditunda ke `requestIdleCallback` (timeout 3 s): iframe
  `__/auth/iframe` + `gapi` (96 KB + 42 KB) tidak lagi berebut dengan LCP.
- Login digambar langsung tanpa menunggu `onAuthStateChanged`; kalau ada sesi,
  App menggantikan form. Ini yang memangkas LCP ~2 detik.

Ukuran bundle (vite build):

| Sebelum (satu bundel) | Sesudah |
|---|---|
| `index-*.js` 869,54 kB (gzip 261,88) | entry `index-*.js` 16,53 kB (6,48 gzip), `react` 218,74 (68,27), `firebase-app` 28,19 (9,37), `firebase-auth` 127,46 (36,30) |
| CSS 20,3 kB (4,78 gzip) | CSS 20,72 kB (4,95 gzip) |
| — | lazy: `App` 23,37, `dashboard` 4,70, `pos` 6,97, `products` 5,95, `incoming` 4,19, `opname` 2,45, `expenses` 5,52, `reports` 5,14, `users` 2,65, `laporan` 3,79, `stokService` 4,28, `firebase-firestore` 461,94 |
| Halaman login mengunduh 890 kB | Halaman login mengunduh ±412 kB (≈125 kB gzip), tanpa Firestore |

Bukti fungsi (produksi, sesi admin disuntik dari custom token lalu dihapus):
- Form masuk tampil langsung (tanpa layar "Memuat"), logo 96×96
  `fetchpriority=high`; mode Daftar/Lupa tetap normal.
- Tombol Google → `accounts.google.com/...context_uri=https://biber-food.web.app`
  (jalur popup-blocked → redirect tetap jalan dengan modul dinamis).
- Sesi tersimpan dipulihkan: reload → Dashboard; 8 halaman (Dashboard, Kasir,
  Data Barang, Barang Masuk, Stok Opname, Biaya Operasional, Laporan, Pengguna)
  terbuka tanpa error; keranjang, modal tambah barang, dan form biaya berfungsi.
- Header produksi: `/assets/*` `immutable`, `/` dan `/index.html` `no-cache`,
  `/fonts/*` `immutable`, gambar 7 hari.
- `firestore.rules` tidak disentuh.

## Kasir responsif + bug uang diterima (22 Des 2026)

- Katalog: `.product-grid` → `repeat(auto-fill, minmax(150px, 1fr))`, tanpa
  aturan 4/3/2 kolom per breakpoint. Kartu tidak terpotong dan halaman/katalog
  tidak punya scroll horizontal (`scrollWidth` = lebar viewport di 360, 775,
  1024, 1280px).
- ≥1024px: dua kolom — katalog + keranjang 320px (`grid-template-columns:
  minmax(0,1fr) 320px`; sebelumnya 390px).
- <1024px: katalog penuh; `.checkout` jadi bottom sheet (`position: fixed`,
  `max-height: 84vh`, `translateY` + `.buka`), dan muncul bilah ringkas
  `.cart-bar` (jumlah item, total, tombol "Lihat keranjang") di bawah. Katalog
  diberi `padding-bottom: 104px` supaya bilah tidak menutupi kartu terakhir
  (diukur: jarak kartu terakhir ke bilah 39px).
- Chip kategori: `overflow-x: auto; flex-wrap: nowrap`, tombol `flex: none` —
  bisa digeser, tidak terpotong (terukur `scrollWidth > clientWidth` di semua
  lebar).
- Bug diperbaiki:
  - "Uang diterima" mulai kosong (`useState('')`, placeholder `0`) dan ikut
    dikosongkan saat keranjang kosong; sebelumnya terisi 50000.
  - "Kembalian" hanya muncul bila `total > 0 && uang >= total`; sebelumnya
    selalu tampil dengan nilai 0.
  - Tombol Bayar nonaktif sampai uang cukup.
  - Setelah transaksi tersimpan: keranjang, uang diterima, dan sheet direset
    (`complete()` sekarang mengembalikan `true/false`).
  - `Modal` di `pos.jsx` belum diimpor (modal scan kamera akan error saat
    dibuka) — sekarang diimpor dari `../ui`.
  - F9: sebelumnya hanya tulisan "Tekan F9" tanpa handler. Sekarang F9
    menyelesaikan pembayaran bila keranjang terisi dan uang cukup.

Bukti uji:
- Lebar terukur — 1280: kolom 3×200px, katalog 702, keranjang 320 statis;
  1024: 2×179px, katalog 446, keranjang 320; 775: katalog 690 penuh, keranjang
  `fixed` + bilah 65px, padding bawah 104px; 360: katalog 360, kartu 155px,
  bilah 65px, `scrollWidth` 360.
- Sheet di 360px: top 309 / bottom 740 (di dalam viewport), berisi daftar
  keranjang, Uang diterima, Kembalian, dan tombol Bayar; tutup lewat X dan
  backdrop.
- Uang/kembalian: kosong + Bayar nonaktif awalnya; isi 1000 (total 2.500) →
  kembalian tetap tersembunyi, Bayar nonaktif; 2500 → "Kembalian Rp 0" dan
  Bayar aktif; 10000 → "Kembalian Rp 7.500".
- F9 diuji pada transaksi nyata (1 item, Rp 2.500): toast "Transaksi berhasil
  disimpan", keranjang 0 item, uang kembali kosong, sheet tertutup, Bayar
  nonaktif. Data uji lalu dibersihkan: transaksi dihapus, stok SKU-001
  dikembalikan 7 → 8, dokumen `ringkasanHarian/2026-12-22` dihapus (memang
  belum ada sebelum uji).
- Scan barcode: modal kamera terbuka (pesan "browser belum mendukung" di
  headless, sesuai), jalur scanner USB (kode + Enter) dan jalur kotak cari
  (ketik SKU-001 + Enter) sama-sama menambah barang ke keranjang.

## Kartu "Outlet aktif" di sidebar sempit (22 Des 2026)

- Mode sempit (sidebar 70px, ±640–1000px): teks "Outlet aktif" dan nama
  outlet disembunyikan (`display:none`, bukan lagi `font-size:0` yang tetap
  memakan tempat), chevron juga disembunyikan. Yang tampil hanya kotak 40×40
  `border-radius:12px` berisi ikon toko 🏪 (emoji 20px), rata tengah
  (`margin:0 auto`), jadi sejajar dengan ikon menu lain.
- Tooltip: `title` + `aria-label` = "Outlet aktif: Biber Food & Drink" pada
  elemen `.store` (teks yang disembunyikan tidak lagi terbaca pembaca layar).
- Mode lebar tidak berubah: kartu tetap 217×52, ikon putih 32×32 radius 8,
  teks dua baris; `white-space: nowrap` dipasang pada `small`/`b` supaya nama
  outlet tidak pecah per kata.
- Tidak ada perubahan markup lain (kelas `.store-text` baru pada pembungkus
  teks agar bisa disembunyikan utuh).

Bukti uji (produksi `https://biber-food.web.app`, sesi admin lalu dihapus):
- 1280px: sidebar 258px, kartu 217×52, ikon 32×32, teks "Outlet aktif |
  Biber Food & Drink" satu baris (tinggi 14px, `white-space:nowrap`), tanpa
  scroll horizontal.
- 775px: sidebar 70px, kartu 40×40 radius 12px, ikon 40×40, teks & chevron
  `display:none`, jarak ikon ke tepi kiri/kanan 15/16px (rata tengah),
  `title` dan `aria-label` terpasang.
- 360px: sidebar memang disembunyikan (`display:none`); `scrollWidth` 353
  untuk viewport 360 → tidak ada scroll horizontal.

## REV-007: scan barcode lewat kamera (22 Des 2026)

- Komponen baru `src/ScanKamera.jsx` (dimuat `React.lazy` saat tombol diklik,
  dipakai Kasir dan form Data Barang). Kamera belakang
  (`facingMode: environment`), modal `.modal` yang kini punya
  `max-height: calc(100vh - 32px); overflow-y:auto` supaya pas di HP.
- Mesin deteksi: `BarcodeDetector` (`ean_13`, `code_128`, `qr_code`) bila ada;
  kalau tidak, `@zxing/browser` (ditambah `@zxing/library` untuk hint format)
  diimpor dinamis saat kamera mulai. Pustaka **tidak** dimuat kalau tombol
  belum diklik (terbukti: chunk `esm-*.js` belum ada sebelum modal dibuka).
- Mode beruntun: kamera tetap terbuka; tiap kode yang dikenali →
  `onKode(kode)` (Kasir: qty +1), bip (WebAudio 880 Hz) + getar, kode yang sama
  diabaikan 1 detik (`ref` kode + waktu), tombol **Selesai** menutup.
- Barcode tidak dikenal: modal menampilkan "Barcode … tidak ditemukan. Coba
  barcode lain, atau ketik kodenya manual di bawah." + toast, kamera tetap
  terbuka, ada kolom **Input manual**.
- Senter (`torch`) muncul hanya bila `track.getCapabilities().torch` ada.
- Galat kamera dipetakan ke bahasa Indonesia: `NotAllowedError` (izin ditolak),
  `NotFoundError`/`OverconstrainedError` (kamera tidak ada), `NotReadableError`
  (dipakai aplikasi lain), `AbortError`.
- Stream dihentikan saat modal ditutup/pindah halaman (cleanup `useEffect`:
  `clearInterval`, `controls.stop()`, `track.stop()`).
- Form Data Barang: kolom barcode sekarang punya baris input + tombol **Scan**
  (mengisi field lalu modal scan menutup), plus peringatan merah
  "Barcode … sudah dipakai <nama>" bila barcode sudah dipakai barang lain
  (barang yang sedang diedit dikecualikan).
- `@zxing/browser` ditambahkan ke `package.json` (satu-satunya dependensi baru).
- `UJI-BARKODE.md` diperbarui: penjelasan mesin kamera, mode beruntun, senter,
  input manual, tombol scan di Data Barang, dan tabel uji dengan kolom
  **Kamera**.

Bukti uji:
- Browser otomasi tidak punya kamera: modal menampilkan "Izin kamera ditolak…",
  lalu `ScanKamera-*.js` tetap terunduh (6,3 kB) dan `esm-*.js` (ZXing) tidak.
- Kamera palsu (`canvas.captureStream`) berisi barcode EAN-13: dengan
  `BarcodeDetector` tidak tersedia di headless, ZXing memuat
  `esm-*.js` (453 kB) + `esm-*.js` (26,9 kB) lalu membaca kode dan menambah
  keranjang berulang (Rp 2.500 → 5.000 → 10.000 → …) tanpa menutup kamera;
  pesan "8991234567891 masuk keranjang" muncul.
- Kode sama 3× dalam satu tick → qty tidak bertambah; setelah 1,2 s → bertambah
  (jeda 1 detik bekerja).
- Tutup modal → track kamera `ended`; pindah halaman → modal & stream berhenti.
- Kode tak dikenal (`ZZZ-999`) → pesan di modal + toast "tidak dikenali".
- Form Data Barang: tombol Scan mengisi barcode `8991234567891` (uji: barcode
  sementara dipasang di SKU-001 lalu dihapus lagi) dan menampilkan
  "Barcode 8991234567891 sudah dipakai ASTOR mini."; saat mengedit barang yang
  sama peringatan tidak muncul.
- Layout: modal 360px = 331×708 (dalam viewport 740, video 255×340); 1024px =
  550×707 (video 500×375); tanpa scroll horizontal.
- Perbaikan susulan: modal scan diberi lapisan `scan-back` (`z-index:70`) lewat
  prop `className` baru di `Modal`. Sebelumnya, saat dibuka dari form Data
  Barang, overlay scan (z-index 4) tertutup modal form yang juga z-index 4 →
  kamera tidak terlihat. Setelah perbaikan: overlay scan z 70 di atas form (z 4)
  dan di atas bilah keranjang (z 50); `elementFromPoint` di tengah video
  mengembalikan elemen video, bukan form.

## Hamburger / drawer sidebar di HP (22 Des 2026)

**Penyebab bug (bukan overlay yang menutupi):** tombol menu di header adalah
`<div className="mobile-menu"><Menu /></div>` — tanpa `onClick` sama sekali,
ukurannya hanya 24×28 px (ikon 24px), dan pada lebar ≤700px sidebar disembunyikan
(`.sidebar{display:none}`) sehingga tidak ada cara membuka navigasi di HP.

Bukti pada build produksi sebelum perbaikan (360px, sesi admin):
- `elementFromPoint` di tengah ikon = SVG di dalam `.mobile-menu` sendiri →
  tidak ada elemen lain (overlay/panel/header) yang menutupi; `pointer-events: auto`.
- Props React elemen itu tanpa `onClick`; `.sidebar` = `display:none`, lebar 0.
- Tap nyata pada koordinat (28, 38) tidak mengubah apa pun: sidebar tetap
  `display:none`, tidak ada backdrop.

**Perbaikan:**
- Tombol jadi `<button type="button" className="mobile-menu">` dengan
  `onClick={() => setDrawer(v => !v)}`, `aria-label`/`aria-expanded`, ukuran
  44×44 px, `z-index:96` (di atas overlay), `touch-action:manipulation`.
- Sidebar di ≤767.98px jadi drawer: `position:fixed`, `translateX(-100%)`,
  `visibility:hidden`, `z-index:90`, terbuka lewat kelas `.buka`. Breakpoint
  burger/lipat sidebar dipisah: `(min-width:768px) and (max-width:1000px)` tetap
  ikon 70px, `≤767.98px` drawer dengan teks penuh.
- `{drawer && <div className="drawer-back">}` (z-index 85) hanya dirender saat
  terbuka; tap di overlay menutup drawer. Overlay yang tidak aktif tidak ada di
  DOM, jadi tidak mungkin menelan ketukan.
- Drawer berisi tombol tutup `.drawer-x` (40×40), dan drawer tertutup saat:
  menu nav diklik, Pengaturan/Keluar diklik, ganti halaman (`useEffect` on
  `view`), tombol Escape, tap overlay, atau tombol burger ditekan lagi.
- `body{overflow:hidden}` selama drawer terbuka (dikembalikan saat ditutup).
- Efek samping yang diperbaiki: di 701–767px teks menu kini tampil di drawer
  (sebelumnya ikon saja dan tanpa cara membuka).

**Uji (emulator, sesi admin):**
- 360px: tombol 44×44 z 96; drawer 300×740 di x=0, z 90, backdrop z 85,
  `body overflow hidden`; tap burger lagi menutup; tap backdrop menutup dan
  overlay hilang; klik "Kasir" menutup drawer dan halaman Kasir muncul;
  lonceng membuka panel (top 84, lebar 336, di dalam viewport); "Keluar" di
  drawer bisa diketuk dan kembali ke halaman masuk.
- 390px: sama, drawer 300px, `scrollWidth` 390 (tanpa scroll horizontal), item
  menu tinggi 43px dan teks tidak terpotong; backdrop menutup.
- 767px: burger tampil; 768/1000px: sidebar ikon 70px tanpa burger;
  1280px: sidebar 258px penuh — tidak ada scroll horizontal di semua lebar.

**Cache:** aset build sudah ber-hash (`assets/index-<hash>.js`), dan
`firebase.json` memberi `index.html` + `/` `Cache-Control: no-cache` sedangkan
`/assets/**` `public, max-age=31536000, immutable` (diverifikasi dengan
`curl -I` di produksi), jadi HP tidak memakai bundle lama.

## Modal scan kamera di HP 360–412px (22 Des 2026)

- **Lapisan:** `.scan-back` naik dari `z-index:70` → **120**, di atas hamburger
  (96), header, bilah keranjang (50), dan bottom sheet (60). Di HP modal jadi
  fullscreen (`width:100%`, `height:100dvh`, `border-radius:0`), jadi judul
  tidak pernah tertimpa tombol hamburger — dan tombol itu berada di bawah
  modal (`elementFromPoint` di titik hamburger = modal).
- **Tinggi & gulir:** `max-height:100dvh` + `.modal` jadi flex column,
  `.scan-body` → flex, stage video/pesan (`.scan-stage`) `overflow-y:auto`.
  Senter, Selesai, dan input manual berada di luar stage sehingga **selalu
  terlihat** walau pesan panjang (uji: stage client 328px vs scroll 403px,
  digulir 0→75, tombol Selesai tetap di dalam viewport).
- **Pesan panjang:** helper `pendekKode()` di `src/ui.jsx` memotong kode
  >24 karakter jadi 24 + `...`; dipakai modal scan ("Barcode … tidak
  ditemukan", "… masuk keranjang") dan toast Kasir ("… tidak dikenali").
  `.scan-alert`, `.scan-ok`, dan `.toast` diberi `overflow-wrap:anywhere`;
  toast juga `max-width:calc(100vw - 32px)` sehingga tidak melebihi layar.
- **QRIS:** kode yang diawali `000201` tidak pernah dicari di katalog;
  modal menampilkan "Ini QR pembayaran, bukan kode barang." dan keranjang
  tidak berubah.

Bukti uji (sesi admin, kamera palsu `canvas.captureStream`) — build produksi
`index-DgaJXjm6.js`:
- 360×740: modal 360×740 (100dvh), z 120, radius 0; Senter & Selesai bawah 557,
  input manual 590–624, Masukkan 670 (semua < 740); tanpa scroll horizontal.
- 412×915, 412×600, 360×560: modal selebar viewport & setinggi viewport,
  semua tombol + input di dalam viewport, `scrollWidth` = lebar layar.
- Barcode EAN-13 `8991234567891` pada barang ASTOR mini (barcode diisi
  sementara untuk uji) → "8991234567891 masuk keranjang", keranjang +1.
- Kode 39 karakter tak dikenal → pesan "Barcode ABCDEFGHIJKLMNOPQRSTUVWX...
  tidak ditemukan…" (24 karakter + `...`) dan toast "Barcode
  ABCDEFGHIJKLMNOPQRSTUVWX... tidak dikenali"; `overflow-wrap:anywhere`
  aktif, lebar pesan 332px (modal 360px), toast 328px (layar 360px).
- QR QRIS (payload `000201…`) → "Ini QR pembayaran, bukan kode barang.",
  keranjang tetap 0.
- Desktop 1280px tidak berubah: modal 550×670 di tengah, radius 14px.

Catatan data: untuk uji ini barcode `8991234567891` dan stok 1 dipasang
sementara pada SKU-001 (ASTOR mini), lalu dikembalikan (barcode dihapus,
stok 0 sesuai kondisi sebelumnya).

## Header seragam + date picker (22 Des 2026)

**Tata letak header**
- Header: `position:sticky; top:0; z-index:20; height:64px; padding:0 var(--page-pad)`,
  border-bottom 1px `--line`. `--page-pad` = 36px (≥640px) dan 18px (<640px),
  dan `.content` memakai `padding:24px var(--page-pad)` — jadi judul sejajar
  dengan tepi kiri konten. Terbukti: judul x = 106 (768), 294 (1024), 294 (1280)
  sama dengan `konten.teksX`; di 640/360 sidebar menjadi drawer sehingga judul
  mengikuti tombol menu (x 72, sesuai spesifikasi HP).
- `.header-leading` (tombol menu) disembunyikan ≥768px supaya tidak menyisakan
  jarak; logo kecil di header dihapus (logo ada di sidebar/drawer).
- Judul `font-weight:600`, `white-space:nowrap`, `overflow:hidden`,
  `text-overflow:ellipsis`; breadcrumb 12px `--muted`. Bukti ellipsis: judul
  panjang 489px di ruang 143px (360px) → terpotong, tepi kanan judul 215 ≤ aksi
  225, tanpa scroll horizontal.
- Kanan: tombol tanggal, lonceng, badge peran. **Tombol Keluar dihapus dari
  header**; Keluar tetap di sidebar bawah dan di drawer HP. Badge peran kini
  membuka menu profil kecil (nama, peran, Pengaturan, Keluar).
- Di <400px badge jadi avatar inisial + tanpa chevron supaya judul dapat ruang.
- Panel lonceng di HP: `top:72px` (header 64 + 8). Tinggi `.pos-page`
  disesuaikan `calc(100vh - 64px)`.

**Date picker (tanpa pustaka tambahan)**
- `src/DatePicker.jsx` (dimuat `React.lazy` saat tombol tanggal diklik):
  kalender Indonesia, minggu mulai **Senin**, navigasi bulan (tidak bisa melewati
  bulan berjalan), tanggal setelah hari ini `disabled`, tombol **Hari ini** dan
  **Tutup**, tutup dengan Escape/klik luar. Di HP popup `position:fixed`
  kanan `12px`, lebar `min(300px, 100vw-24px)`.
- Tanggal terpilih memfilter tampilan: Dashboard menggeser jendela 7 hari
  (`awalPeriode('mingguan', tanggal)`) dan menyaring dokumen `tanggal <= terpilih`
  serta transaksi `waktu <= akhir hari terpilih`. Label ikut berubah
  ("Omzet 8 Des", "Transaksi 8 Des", "7 hari hingga 8 Des").
- Penanda saat bukan hari ini: titik merah + teks "Melihat data" (≥1024px) dan
  tombol berubah warna (`date.ubah`).
- Reset ke hari ini setiap login/akun berganti (`useEffect` pada `user.uid`).
- Kasir & penyimpanan transaksi **tidak** terpengaruh: `simpanPenjualan` memakai
  `serverTimestamp()` (`src/stokService.js:60`); header Kasir tetap menampilkan
  tanggal pilihan, tapi struk memakai waktu nyata ("#0087 · Hari ini").

Bukti uji (produksi `index-DJ9vJ8ul.js`, sesi admin):
- 360/640: menu kiri (x 18), judul x 72, crumb 12px (tampil ≥640), header 64px,
  popup 300×… di dalam layar (kiri 48..348).
- 768/1024/1280: judul sejajar konten (106/294/294), popup di dalam layar.
- Sticky: gulir 500px → header tetap `top:0`, tinggi 64.
- Kalender: "Desember 2026", Sen–Min, 9 tanggal masa depan nonaktif (23–31),
  pilih 8 → popup tertutup, tombol "8 Des 2026 Melihat data", statistik jadi
  "Omzet 8 Des / Keuntungan 8 Des / Transaksi 8 Des", grafik "7 hari hingga
  8 Des"; "Hari ini" mengembalikan ke "22 Des 2026" tanpa penanda.
- Keluar dari menu profil mengakhiri sesi; login lagi → tombol kembali
  "22 Des 2026" (tanpa penanda).
- Kasir saat header "8 Des 2026": bill tetap "#0087 · Hari ini".

## Suara & peringatan notifikasi di aplikasi (22 Des 2026)

**Berkas suara:** `public/sound/notif.wav` — dibuat lokal (dua nada 880/1320 Hz,
0,36 detik, 22.050 Hz mono 16-bit), **15,9 KB** (batas 30 KB). Tanpa server,
tanpa pustaka, tanpa paket berbayar.

**Pemicu (hanya admin):**
1. Barang **melintasi** batas menipis: stok sebelumnya `> batasMinimal` lalu
   `<= batasMinimal` (batas yang sama dengan Data Barang/Dashboard:
   `stok <= batasMinimal`). Teks "habis" bila stok jadi 0, "menipis" bila masih
   > 0. Turun lagi dari menipis ke 0 tidak membunyikan ulang, hanya memperbarui
   teks; barang yang dinaikkan lagi di atas minimum bisa memicu lagi.
2. Akun baru dengan role `menunggu` muncul di daftar.

**Perilaku:** bunyi pendek + lonceng bergetar (animasi 0,7 s) + titik merah;
maksimal satu bunyi per 30 detik (getar & daftar tetap diperbarui); beberapa
barang sekaligus → satu bunyi, teks diringkas ("3 barang baru habis").
Snapshot pertama setelah halaman dimuat/login hanya jadi acuan, jadi 136 barang
yang sudah habis tidak membunyikan apa pun. Operator/kasir: pengawas tidak
aktif (`aktif: role === 'admin'`) dan kontrol suara tidak tampil.

**Autoplay & bisu:** `src/suara.js` membuka audio pada pointerdown/keydown
pertama (memutar berkas dalam keadaan muted lalu unmute). Bila belum aktif,
panel lonceng menampilkan **"Ketuk untuk mengaktifkan suara"**; setelah aktif
tombolnya jadi **Bisukan suara / Aktifkan suara** dan pilihan disimpan di
`localStorage` (`biber.suara.bisu`).

**Tanpa query baru:** `products` di App dan `users` di `useDaftarPengguna`
diubah dari `getDocs` sekali menjadi `onSnapshot` pada query yang sama, sehingga
perubahan stok/akun dari perangkat lain langsung terdeteksi (bukan query
tambahan). `firestore.rules` tidak diubah.

Bukti uji (build lokal `index-*.js` + produksi `index-DZ6O9z2l.js`, sesi admin,
`play()` dihitung lewat stub karena headless tanpa perangkat audio):
- Baseline: panel "136 barang stok habis", tidak ada bunyi/getar, tanpa daftar
  "baru".
- Naikkan SKU-002 ke 10 (di atas min 5) → tidak ada bunyi; turunkan ke 0 →
  bunyi `notif.wav`, getar terdeteksi (MutationObserver), panel
  "1 barang baru habis".
- SKU-004 10 → 1 (min 2) → "1 barang baru menipis" + bunyi.
- Dua pemicu 1,2 detik berjauhan → hanya **satu** bunyi (batas 30 detik),
  dua getar, dua baris di daftar.
- Batch tiga barang (SKU-008/009/010) habis bersamaan → satu bunyi, teks
  "3 barang baru habis" (satu baris).
- Akun `users/uji-notif-temp` (role menunggu) → getar + "1 akun baru menunggu
  persetujuan" (bunyi tertahan batas 30 detik, lalu bunyi setelah 32 detik).
- Sesi **kasir** (uid akun kasir asli): panel tanpa kontrol suara, pemicu stok
  → 0 bunyi, 0 getar.
- Autoplay: sebelum interaksi panel menampilkan "Ketuk untuk mengaktifkan
  suara"; setelah klik nyata → "Bisukan suara"; toggle menyimpan
  `localStorage` 1/0 dan bertahan setelah reload.
- Data uji dikembalikan: semua 136 barang stok 0 (kondisi awal), dokumen akun
  uji dihapus.

## Performa daftar barang & aset (22 Des 2026)

**1. Daftar bertahap (Kasir & Data Barang).** 24 kartu/baris pertama dirender,
sisanya ditambah lewat tombol **"Muat lebih banyak (N lagi)"** atau otomatis saat
ujung daftar terlihat (`IntersectionObserver`, `rootMargin: 240px`). Pencarian &
chip kategori tetap menyaring seluruh data, lalu hasilnya dipotong untuk render.
Filter berubah → kembali ke 24 pertama.

**2. Memo.** `components/KartuBarang.jsx` (katalog Kasir) dan baris
`BarisBarang` di `components/ProductTable.jsx` dibungkus `React.memo`; prop
distabilkan lewat `useCallback` (`addCart`, `changeQty`, `complete` di
`hooks/useKeranjang`, `notify` di `hooks/useToast`, `bukaEdit`/`bukaTambah` di
`hooks/useProdukForm`) dan `useMemo` (daftar tersaring, total). Mengetik di
pencarian tidak lagi membuat ulang 136 kartu.

**3. Gambar.** Semua `Foto` di daftar memakai thumbnail 200px di
`public/img/produk/thumb/<KODE>.webp` (120 file, rata-rata 4 KB, **maks 10,5 KB**,
total 476 KB; sebelumnya 1.874 KB). `loading="lazy"`, `decoding="async"`,
`width`/`height` 200. Gambar asli tetap ada di `public/img/produk/` dan dipakai
bila komponen meminta `asli` (tampilan besar). Skrip konversi satu kali:
`scripts/buat-thumb.py` (Pillow, turunkan kualitas sampai ≤15 KB).

**4. Google.** Preload `import('firebase/auth')` saat modul dimuat dihapus;
`GoogleAuthProvider` + `signInWithPopup/Redirect` baru diambil di handler klik
(`await import('firebase/auth')` — modul sudah ada untuk form email sehingga
selesai seketika, popup tetap dianggap tindakan pengguna).

**5. Cache (firebase.json).** `/assets/**` dan `/img/**` (termasuk thumb)
`public, max-age=31536000, immutable`; `/` + `/index.html` + `/sw.js`
`no-cache`; `/fonts/**` immutable. Aturan lama `**/*.@(jpg|…)` 7 hari dihapus.

**6. Impor tak terpakai.** `LABEL_PERAN` (App), `persen` + `ArrowUpRight`
(dashboard) dihapus. Firestore/Auth sudah memakai impor modular (`collection`,
`onSnapshot`, `query`, `doc`, `serverTimestamp`, dst.), tidak ada `import * as`.
`firestore.rules` tidak diubah.

**Ukuran & permintaan**

| | Sebelum | Sesudah |
|---|---|---|
| Bundle JS (dist) | 1.395 KB / 25 chunk | 1.396 KB / 25 chunk |
| CSS | 30 KB | 30 KB |
| Chunk App | 35,0 KB | 35,2 KB |
| Kasir: kartu dirender | 136 | 24 (→48/72 saat scroll) |
| Kasir: node DOM | 1.186 | 404 |
| Kasir: gambar produk | 21 file, 340 KB | 21 thumb, 91 KB |
| Kasir: transfer halaman | 847 KB | 602 KB |
| Data Barang: baris | 136 | 24 (→48 saat "Muat lebih banyak") |
| Data Barang: node DOM | 3.176 | 714 |
| Login: permintaan / byte | 12 / 495 KB | 18 / 631 KB* |
| Login Lighthouse mobile (produksi) | 75 (TBT 930 ms, SI 4,6 s)** | **93** (FCP 1,6 s, LCP 1,9 s, TBT 290 ms, SI 2,2 s, 18 permintaan, 323 KiB) |

\* Enam permintaan/133 KB tambahan berasal dari iframe redirect Firebase Auth
(`__/auth/iframe` + gapi) yang dijalankan `getRedirectResult` saat idle — sudah
begitu sejak sebelumnya, hanya kadang jatuh di luar jendela ukur Lighthouse.
\** Angka dari pengguna (produksi, sebelum perubahan).

Bundle tidak bertambah karena perubahan ini hanya memotong pekerjaan runtime:
Vite sudah memecah firebase (app/auth/firestore), React, dan pustaka scan per
chunk; sisa isi `firebase-firestore` adalah fungsi modular yang memang dipakai.

Bukti uji: Kasir 24 kartu (DOM 404), "Muat lebih banyak (112 lagi)" → 48 → 72
(dan otomatis saat scroll di HP & katalog desktop); pencarian "INDOMIE rendang"
(barang ke-130) menemukan 1 kartu; Data Barang 24 baris → 48 lewat tombol;
klik kartu tetap menambah keranjang (toast "Stok barang sudah habis" saat stok 0);
modal edit tetap terisi; 0 error konsol.

## Halaman Pengaturan: Akun & Toko (22 Des 2026)

**Halaman baru** `src/pages/pengaturan.jsx` (dua tab) — dibuka dari tombol
**Pengaturan** di sidebar/drawer dan menu profil header. Modal profil lama
(`components/ProfilModal.jsx`) dihapus karena isinya pindah ke tab Akun.
`IZIN_MENU` kini memuat `pengaturan` untuk operator, kasir, dan admin;
judul header memakai `semuaHalaman` (nav + pengaturan).

**Tab Akun (semua peran)** — `components/pengaturan/AkunTab.jsx`
- Edit profil: nama tampilan (wajib, maks 40) + email read-only;
  `updateProfile` lalu toast "Nama tampilan tersimpan".
- Ganti kata sandi: kata sandi lama → `reauthenticateWithCredential`
  (`EmailAuthProvider`), lalu `updatePassword`. Validasi: lama wajib, baru
  min 6 karakter, ulangan harus sama, baru ≠ lama. Pesan galat bahasa
  Indonesia (termasuk "Kata sandi lama salah", `too-many-requests`,
  `weak-password`, `requires-recent-login`). Akun Google: keterangan
  "Masuk lewat Google…" dan form disembunyikan.
- Suara notifikasi: tombol aktif/bisu memakai `useSuara` yang sudah ada
  (localStorage `biber.suara.bisu`).

**Tab Toko (khusus admin)** — `components/pengaturan/TokoTab.jsx`
- Info toko (nama wajib maks 60, alamat, telepon divalidasi 5–20 karakter
  angka/spasi/+/-/kurung), struk (teks footer, checkbox tampilkan logo),
  batas stok minimum standar (angka 0–9999).
- Disimpan ke `pengaturan/toko` lewat `simpanPengaturanToko()` di
  `stokService.js` (setDoc merge + `updatedAt`).
- Tab **Toko** hanya dirender untuk admin (`bolehToko = role === 'admin'` di
  halaman, `{bolehToko && <button…>}` dan cabang render) — peran lain tidak
  melihat tab maupun form.
- Nilai `batasMinimalStandar` dipakai sebagai isi awal kolom "Batas minimum"
  saat menambah barang baru (`useProdukForm` menerima `minStandar`).

**Firestore rules** — wildcard `pengaturan/{dokumen}` dipecah:
`pengaturan/kategori` tetap (baca staf, tulis operator+admin) dan
`pengaturan/toko` baru: **baca semua yang login, tulis hanya admin**.
Aturan lain tidak disentuh. Terverifikasi lewat REST dengan token tiap peran:
admin tulis 200 · kasir baca 200 / tulis 403 · operator baca 200 / tulis 403 ·
tanpa login 401 · `pengaturan/kategori` tetap terbaca (404 = dokumen kosong).

Bukti uji (akun uji email+sandi sementara, dihapus setelah uji):
- Login form → Pengaturan lewat tombol sidebar: tab Akun/Toko, 3 kartu Akun,
  form sandi tampil untuk akun password.
- Simpan nama → toast "Nama tampilan tersimpan" + nama sidebar berubah.
- Sandi: ulangan beda → "Ulangi kata sandi baru dengan sama"; lama salah →
  "Kata sandi lama salah"; benar → "Kata sandi berhasil diganti", field
  dikosongkan, dan login dengan sandi baru berhasil (sandi lama ditolak).
- Suara: tombol "Ketuk untuk mengaktifkan suara" → "Suara aktif — bisukan".
- Toko: simpan tanpa nama → "Nama toko wajib diisi"; telepon "abc" ditolak
  (pesan format); simpan valid → toast "Pengaturan toko tersimpan" dan dokumen
  `pengaturan/toko` berisi nama/telepon/alamat/strukFooter/tampilkanLogo/
  batasMinimalStandar/updatedAt. "Batas minimum" di form barang baru terisi 5.
- Render guard: akun peran kasir → halaman Pengaturan hanya tab **Akun**,
  tanpa tab/form Toko; menu kasir tetap Dashboard + Kasir.
- Layout: 360px (isi 324px, tanpa scroll horizontal, tab & tombol di dalam
  layar) dan 1280px; tab bisa digulir mendatar di HP.
- Data uji dikembalikan: `pengaturan/toko` = nama "Biber Food & Drink",
  alamat/telepon/footer kosong, logo tampil, batas standar 0; akun Auth uji
  dan dokumen `users/{uid}`-nya dihapus.

## Temuan Lighthouse: aksesibilitas & SEO (22 Des 2026)

**Kontras.** Teks kecil di panel merek halaman masuk/daftar/lupa memakai putih
85% di atas `#c62828` (efektif #f6dfdf, rasio 4,42). Diganti putih penuh
(`.masuk-panel p`, `.masuk-panel li span` → `color:#fff`), rasio **5,59**
(≥4,5). Audit menyeluruh dengan **axe-core 4.9.1** (WCAG 2.0/2.1 A+AA) pada
halaman masuk, daftar, lupa, Dashboard, Kasir, Data Barang, Barang Masuk,
Stok Opname, Biaya Operasional, Laporan, Pengguna, serta Pengaturan (Akun &
Toko) kini **0 pelanggaran**.

**Landmark.** Halaman login memakai `<main className="masuk-page">` (tepat satu
`<main>`); shell aplikasi tetap satu `<main>` berisi header + konten, sidebar
`<nav>`, header `<header>`. Aturan `main{margin-left…}` diubah menjadi
`.shell main{…}` supaya `<main>` di halaman login tidak ikut terdorong 258px —
geometri kartu login kembali sama (1280: form 160/180/480×521, panel 640/480;
360: 16/190/328).

**Perbaikan aksesibilitas lain yang ditemukan axe/Lighthouse**
- Kasir: area keranjang yang bisa digulir kini fokusabel
  (`role="region"`, `aria-label="Keranjang"`, `tabIndex=0`) —
  `scrollable-region-focusable`.
- Pengguna: setiap `<select>` peran punya `aria-label` ("Peran untuk …") —
  `select-name`.

**SEO.** `public/robots.txt` berisi `User-agent: *` / `Allow: /` (tanpa
Sitemap); file statis dilayani langsung oleh Hosting — terverifikasi di
produksi: `GET /robots.txt` → 200 `text/plain; charset=utf-8`, isi teks
(bukan HTML). `index.html` sudah punya `<title>Biber Food & Drink — Kasir</title>`,
`<meta name="description" content="Kasir dan stok Biber Food & Drink">`, dan
`<html lang="id">`.

**Hasil Lighthouse mobile (produksi, throttling simulasi)**

| Kategori | Sebelum | Sesudah |
|---|---|---|
| Performance | 93 | **95** (FCP 1,7 s · LCP 1,9 s · TBT 230 ms · SI 2,0 s · CLS 0 · 16 permintaan · 229 KiB) |
| Accessibility | — | **100** |
| Best Practices | — | **100** |
| SEO | — | **100** |

**Performa (status rencana sebelumnya — sudah ada, tidak diulang):**
daftar bertahap 24 + memo (Kasir 136→24 kartu, DOM 1.186→404), thumbnail WebP
200px (maks 10,5 KB) + `loading=lazy`/`decoding=async`, impor Google saat klik,
cache `/assets/**` & `/img/**` immutable — semuanya masih aktif dan terverifikasi
di deploy ini.

## Penguatan keamanan — Langkah 1: Firestore Rules (22 Des 2026)

**Celah yang ditutup**
- `barang`: dulu `allow write: if staf()` sehingga kasir bisa membuat,
  menghapus, dan mengubah harga. Sekarang kasir hanya boleh `update` dengan
  `affectedKeys().hasOnly(['stok'])` dan `stok` angka >= 0; create/delete
  hanya operator/admin.
- `transaksi`: kasir hanya boleh membuat; update/delete hanya admin.
- `pengaturan/toko`: read `masuk()` → `staf()`, jadi peran "menunggu" ditolak.
- `pengeluaran`, `pergerakanStok`, `pengaturan/kategori`: pola
  `masuk() && peranSaya() in [...]` diganti helper `operatorAtauAdmin()` yang
  selalu memeriksa `exists(users/{uid})` lebih dulu.
- Validasi tipe/rentang ditambahkan untuk semua koleksi: angka >= 0, ukuran
  teks, tanggal `YYYY-MM-DD` (bulan 01-12, hari 01-31), `waktu is timestamp`,
  `items` list 1..200, `bayar >= total`, `kembalian >= 0`, dan `affectedKeys`
  yang diizinkan pada update (pergerakanStok hanya `diproses`, users hanya
  `role` in admin/operator/kasir/menunggu, ringkasanHarian hanya kunci yang
  dikenal).
- Admin tidak bisa menghapus dokumen `users` miliknya sendiri (mencegah
  kehilangan admin terakhir). Nama field divalidasi sesuai yang ditulis
  aplikasi (`nama`, `hargaJual`, `hargaModal`, `batasMinimal`, `stok`, ...),
  dengan alias lama (`name`/`sell`/`buy`/`stock`/`min`) tetap diterima agar
  barang lama tidak terkunci.
- Validasi hanya dipasang pada create/update; `read` tidak boleh menyentuh
  `request.resource` (kalau tidak, semua pembacaan akan ditolak).

**Tes** — `scripts/uji-rules.mjs` menjalankan 83 kasus lewat Firebase Rules API
`projects:test` (tidak butuh Java/emulator), dengan `functionMocks` untuk
`get`/`exists` per peran: **83/83 sesuai harapan**.
Selain itu 28 kasus dijalankan terhadap aturan yang **sudah dideploy** dengan
akun sungguhan (email+sandi, lalu dokumen peran dibuat sendiri seperti alur
aplikasi): **28/28 sesuai** —
kasir baca barang 200, patch stok 200, patch harga 403, stok negatif 403,
simpan transaksi 200, hapus transaksi 403, baca pengeluaran 403, baca toko 200,
tulis toko 403, baca pergerakanStok 403 · operator baca pengeluaran 200, buat &
hapus barang 200, ubah harga 200, simpan pengeluaran 200, tulis toko 403 ·
menunggu baca barang/toko/transaksi 403, baca akun sendiri 200 · admin hapus
transaksi/pengeluaran 200, ubah peran 200, ubah nama akun 403, hapus akun
sendiri 403, hapus akun lain 200 · tanpa login 401.

**Uji end-to-end di UI (peran kasir)**: login kasir → Kasir → BORI-BORI 1 pcs →
Bayar & simpan → "Transaksi berhasil disimpan dan stok diperbarui"; dokumen
transaksi, stok berkurang, dan `ringkasanHarian` hari itu tercipta. Semua data
uji dihapus kembali (transaksi, ringkasan hari itu, stok SKU-005 kembali 0, akun
uji dihapus).

**Catatan**: `ringkasanHarian` tetap diagregasi dari klien, jadi rules hanya
menjaga bentuk/tipe, bukan integritas angka. Integritas penuh butuh Cloud
Functions (di luar cakupan langkah ini).

### Langkah 1a: penutupan dua celah peran (22 Des 2026)

- `users` **delete**: `allow delete: if admin() && request.auth.uid != uid`
  (sudah ada sejak langkah 1) — dipersempit penulisannya dan diuji ulang pada
  rules live: admin menghapus dokumennya sendiri → **403**.
- `users` **update**: admin tidak boleh menurunkan perannya sendiri.
  `allow update: if admin() && kunciBaru().hasOnly(['role'])
   && role in [...] && (request.auth.uid != uid || role == 'admin')`.
  Bukti pada rules live: admin mengubah perannya sendiri jadi `kasir` → **403**,
  mengubah ke `admin` (no-op) → 200, admin lain mengubah peran admin lain → 200.
- Tes `scripts/uji-rules.mjs` bertambah 3 kasus (86 total, **86/86**):
  `admin hapus akun sendiri` DENY, `admin turunkan peran sendiri` DENY,
  `admin pertahankan peran sendiri` ALLOW, `admin ubah peran admin lain` ALLOW.

Catatan: kalau Rules Playground menampilkan "Allowed" untuk delete akun sendiri,
periksa apakah halaman Console memuat ruleset terbit terbaru (ruleset live saat
ini memuat syarat `request.auth.uid != uid`).

### Langkah 1b: isi lonceng per peran (22 Des 2026)

`components/Lonceng.jsx`: isi panel dibatasi per peran dan barang masuk kini
ditampilkan sebagai daftar (bukan hanya jumlah):
- **Admin**: stok menipis/habis + akun menunggu persetujuan + barang masuk
  (5 terakhir: nama produk, jumlah, satuan) + tombol suara.
- **Operator**: stok menipis/habis + barang masuk 5 terakhir. Tidak ada akun
  menunggu dan tidak ada tombol suara.
- **Kasir**: hanya stok menipis/habis (klik membuka Dashboard, bukan Data Barang).
- **Menunggu**: tidak dirender sama sekali (App hanya menampilkan halaman
  tunggu persetujuan; header, sidebar, dan lonceng tidak ada).

Query pengikut peran: `users` hanya dimuat untuk admin, `pergerakanStok` hanya
untuk admin/operator — jadi kasir dan akun menunggu tidak pernah mengirim
pembacaan yang akan ditolak rules.

Bukti di browser (build lokal, akun asli):
- Operator: panel = "131 barang stok habis · 3 barang menipis · 2 barang masuk
  belum diproses (CANON BALL +13 pcs, BETTER caramel +12 pcs)" — tanpa akun
  menunggu, tanpa kontrol suara.
- Kasir: panel = stok saja; teks "barang masuk"/"akun menunggu" tidak ada;
  konsol tanpa error.
- Admin: panel = stok + "1 akun menunggu persetujuan" + "2 barang masuk belum
  diproses (…) + tombol suara".
- Menunggu (anggadelfiana19@gmail.com): hanya teks "Menunggu persetujuan
  admin"; tidak ada `header`, `.sidebar`, maupun `.bell`.

### Langkah 1c: akun "menunggu" — penyebab dan penutupan (22 Des 2026)

**Penyebab yang ditemukan** (bukan UI):
1. **Kode lama menulis `role: 'operator'` saat mendaftar.** Sebelum commit
   `4a4d864`, `stokService.js` menyimpan
   `tx.set(ref, { email, nama, role: 'operator', waktu })` dan `usePeran`
   memakai default `'operator'` (state awal, saat dokumen tidak ada, dan saat
   pembacaan gagal). Akun yang dibuat pada masa itu **punya `role: 'operator'`
   di Firestore**, sehingga sah mendapat lonceng + data operator. Bukti:
   `git show 4a4d864^:src/stokService.js` baris 197, dan diff `4a4d864`
   mengganti `'operator'` → `MENUNGGU`.
2. Sisa kode benar: `usePeran` sekarang default `MENUNGGU`, `daftarkanPengguna`
   menulis `role: 'menunggu'`, dan `App` menampilkan halaman tunggu sebelum
   shell dibuat. Akun yang terlihat punya lonceng karena dokumennya memang
   `operator` (data), bukan karena UI.

**Perbaikan**
- `App.jsx`: listener `barang` tidak lagi dijalankan untuk peran "menunggu"
  (`useProduk(role === MENUNGGU ? null : user)`), jadi akun menunggu tidak
  mengirim query yang akan ditolak rules. `users` (admin) dan `pergerakanStok`
  (admin/operator) sudah dibatasi sebelumnya.
- Data akun lama yang masih `operator` karena kode lama: admin dapat mengubah
  perannya menjadi **Menunggu** di menu Pengguna (tidak ada perubahan data
  otomatis, supaya tidak ada akun staf yang tiba-tiba kehilangan akses).

**Bukti**
- Akun "menunggu" (anggadelfiana19@gmail.com) di browser: tidak ada `.shell`,
  `header`, `.sidebar`, `.bell`; teks hanya "Menunggu persetujuan admin";
  konsol tanpa error.
- Aturan live (REST dengan token akun itu): baca barang/toko/pengeluaran/
  pergerakanStok/ringkasanHarian/kategori = **403**, simpan transaksi = **403**,
  baca dokumen akun sendiri = **200**.

### Langkah 1d: bukti pembatasan per peran lewat tes rules (22 Des 2026)

Aplikasi tidak memakai routing URL, jadi "memaksa alamat" tidak menguji apa pun.
Pembatasan dibuktikan di sisi server (Rules API `projects:test`, 94 kasus) dan
dengan REST terhadap aturan yang sudah dideploy:

| Peran | Tindakan yang dicoba | Hasil |
|---|---|---|
| operator | `update pengaturan/toko` | **DENY** (403 pada REST) |
| operator | `update kategori` | ALLOW |
| kasir | `read pengeluaran` (list) | **DENY** (403) |
| kasir | `create pengeluaran` | **DENY** |
| kasir | `update barang` harga/nama | **DENY** |
| kasir | `update barang` hanya `stok` | ALLOW |
| kasir | `delete` barang / `update`/`delete` transaksi | **DENY** |
| menunggu | `read` barang, toko, transaksi, pengeluaran, pergerakanStok, ringkasanHarian, kategori, akun orang lain | **DENY** (semua 403) |
| menunggu | `create` transaksi, `update` toko | **DENY** |
| menunggu | `read` dokumen akun sendiri | ALLOW (200) |
| tanpa login | semua | **DENY** (401/403) |

Tambahan kasus baru pada skrip: `kasir tulis pengeluaran`, dan matriks
"menunggu" untuk pengeluaran, pergerakanStok, ringkasanHarian, kategori, akun
orang lain, simpan transaksi, tulis toko.

### Langkah 1e: izin ganti nama sendiri di users (22 Des 2026)

Sebelumnya `users` hanya bisa di-`update` oleh admin dan hanya field `role`,
sehingga edit nama tampilan ditolak rules. Ditambahkan cabang kedua
(blok admin tidak berubah):

```
allow update: if (admin()
    && kunciBaru().hasOnly(['role'])
    && request.resource.data.role in ['admin','operator','kasir','menunggu']
    && (request.auth.uid != uid || request.resource.data.role == 'admin'))
  || (request.auth.uid == uid
    && kunciBaru().hasOnly(['nama'])
    && teks(request.resource.data.nama, 60));
```

Tes (`scripts/uji-rules.mjs`, 94 → **98/98**): `kasir ubah nama sendiri` ALLOW,
`kasir ubah peran sendiri` DENY, `kasir ubah nama akun lain` DENY,
`kasir ubah nama sendiri jadi kosong` DENY.

Bukti pada rules live (REST, akun asli, data tidak berubah):
kasir ubah nama sendiri 200 · kasir ubah role sendiri 403 · kasir ubah nama
akun lain 403 · kasir ubah nama+role sekaligus 403 · nama kosong 403 ·
operator ubah nama sendiri 200 · admin ubah peran akun lain 200 · **admin ubah
nama akun lain tetap 403** · admin ubah nama sendiri 200.

Catatan: karena syaratnya "uid == uid", akun **menunggu** juga bisa mengubah
`nama`-nya sendiri (200) — masih tidak bisa membaca/menulis koleksi lain. Kalau
ingin dibatasi hanya untuk staf, tinggal tambahkan `staf() &&` di cabang itu.

### Langkah 1f: nama tampilan tersinkron (22 Des 2026)

- Rules: cabang "ubah nama sendiri" sekarang mensyaratkan **staf()**, jadi akun
  "menunggu" tidak bisa menulis apa pun (sebelumnya bisa mengubah `nama`
  sendiri). Blok admin untuk `role` tidak berubah.
- `components/pengaturan/AkunTab.jsx`: setelah `updateProfile` (Auth) berhasil,
  nama juga ditulis ke `users/{uid}.nama` lewat `updateDoc`. Bila penulisan
  Firestore gagal, muncul pesan jelas —
  "Nama tampilan berubah, tetapi gagal disimpan ke daftar Pengguna: <kode>.
  Coba simpan lagi setelah koneksi pulih." — bukan diam.
- Tes: 98 → **99/99**, tambah `menunggu ubah nama sendiri` DENY.
- Bukti produksi: rules live → kasir ubah nama sendiri **200**, menunggu ubah
  nama sendiri **403**, kasir ubah role sendiri 403, kasir ubah nama akun lain
  403. UI: kasir ganti nama ke "Kasir Uji Coba" → Auth `displayName` dan
  `users/<uid>.nama` sama-sama berubah, dan menu **Pengguna** milik admin
  langsung menampilkan "Kasir Uji Coba" (listener onSnapshot). Data uji
  dikembalikan ke "Kasir".

### Langkah 1g: kelola akun (setujui/tolak/pulihkan/hapus) (22 Des 2026)

**Status baru `ditolak`**
- Rules `users` update: daftar peran menjadi
  `['admin','operator','kasir','menunggu','ditolak']`. Aturan lain tidak berubah
  (admin tetap tidak bisa mengubah/menghapus akunnya sendiri; create hanya
  `role: 'menunggu'`). `staf()` tidak memuat `ditolak`, jadi akun ditolak tidak
  punya akses data.
- `peranSah()` mengenali `ditolak` sebagai status sah; `IZIN_MENU.ditolak = []`.
- Tes rules 99 → **107/107**: `admin menolak akun` ALLOW, `admin pulihkan akun`
  ALLOW, `ditolak baca barang/transaksi/pengaturan toko` DENY, `ditolak baca
  akun sendiri` ALLOW, `ditolak ubah role sendiri` DENY, `ditolak ubah nama
  sendiri` DENY.

**Menu Pengguna (admin)**
- Menunggu: pilih peran (Kasir/Operator) + **Setujui** + **Tolak**.
- Aktif (operator/kasir/admin lain): ubah peran + **Simpan** + **Tolak** +
  **Hapus**.
- Ditolak: **Pulihkan** (kembali ke Menunggu) + **Hapus**.
- Baris akun sendiri: semua tombol/select nonaktif.
- Konfirmasi modal untuk Tolak & Hapus. Modal Hapus memuat catatan bahwa akun
  login tetap ada di Firebase Authentication (dan bisa muncul lagi) dan untuk
  menghapus total harus lewat Firebase Console → Authentication.
- Hapus memakai `hapusPengguna()` (`stokService`) = `deleteDoc`/transaction
  delete pada `users/{uid}` saja; transaksi lama tidak disentuh.
- Di lebar ≤520px tabel akun berubah menjadi kartu bertumpuk (`.tabel-akun`);
  di 360px tidak ada scroll horizontal dan semua tombol dalam layar.

**Halaman akun ditolak** — `components/Ditolak.jsx`: hanya kartu
"Pendaftaran Anda ditolak. Hubungi admin…" + **Keluar** (+ "Periksa status"),
tanpa header, lonceng, sidebar, atau menu.

**Akun ditolak yang login ulang** tidak berubah menjadi menunggu: dokumennya
sudah ada, dan `daftarkanPengguna` hanya menulis bila dokumen belum ada.

**Dokumen dihapus saat akun masih login** — `usePeran` kini memakai
`onSnapshot` (dulu `getDoc`): saat dokumen hilang, aplikasi langsung kembali ke
halaman "Menunggu persetujuan admin" dan dokumen baru (`role: 'menunggu'`)
dibuat, tanpa error.

**Lonceng admin** menghitung akun menunggu secara eksplisit (`u.role ===
'menunggu'`), jadi akun `ditolak` tidak ikut dihitung.

**Pembeda akun di menu Pengguna**: tiap baris menampilkan teks kecil
`ID …<6 karakter terakhir UID> · daftar <tanggal>` dari `users/{uid}.waktu`
(dokumen lama tanpa `waktu` → "tanggal tidak tercatat"), supaya akun dengan
email sama tetap bisa dibedakan. Tidak ada perubahan rules.

**Bukti uji produksi** (akun uji `uji.tolak.*@biber.test`, dihapus setelah uji):
Tolak → toast "Akun … ditolak", baris menjadi "Ditolak | Pulihkan | Hapus" ·
login akun itu → kartu "Pendaftaran Anda ditolak", tanpa header/lonceng/menu,
konsol bersih · reload → tetap ditolak · admin Pulihkan → tab akun langsung
berubah ke "Menunggu persetujuan admin" (onSnapshot) · admin menghapus dokumen
saat akun login → halaman "Menunggu" + dokumen baru `role: menunggu`, tanpa
error · Setujui → peran Operator, tombol berubah ke Simpan/Tolak/Hapus ·
Hapus → modal berisi catatan Authentication, konfirmasi → dokumen `users`
hilang (404), toast "dihapus dari daftar pengguna", data lain utuh.

### Ikon tampil/sembunyikan kata sandi (22 Des 2026)

- Komponen baru `src/components/PasswordInput.jsx` — satu sumber untuk semua
  kolom kata sandi: `type="button"` (tidak men-submit form), `aria-label`
  "Tampilkan/Sembunyikan kata sandi" + `aria-pressed`, area ketuk **44x44**,
  input diberi `padding-right: 52px` agar ikon tidak menimpa teks.
  Bisa terkendali (props `tampil`/`setTampil`) atau mandiri.
- Halaman masuk/daftar: `components/login/PasswordField.jsx` kini pembungkus
  tipis `PasswordInput` (gaya input login dipertahankan, padding kanan 52px),
  jadi ikonnya identik dengan Pengaturan → Akun. Halaman **Lupa sandi** memang
  hanya punya kolom email (tidak ada kolom sandi), jadi tidak berubah.
- Pengaturan → Akun: tiga kolom (sandi lama, baru, ulangi) masing-masing punya
  toggle sendiri; semua kembali tersembunyi setelah perubahan sandi berhasil
  (`sembunyikanSemua()` di cabang sukses).

Bukti UI (build lokal, 360px dan 1280px): tiap kolom `type=password` +
`aria-label "Tampilkan kata sandi"`, tombol `type=button`, ukuran 44x44,
`padding-right 52px`, `overlap: false`, tidak ada scroll horizontal
(`scrollWidth 360 = vw`). Klik mata kolom 2 hanya mengubah kolom 2
(`[password, text, password]`), klik kolom 1 → `[text, text, password]`,
`aria-pressed` ikut berubah. Login: `paddingRight 52px`, tombol 44x44 di dalam
batas input.

### Drawer HP: bisa digulir & "Keluar" tidak tertutup (22 Des 2026)

- `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- Drawer (`@media max-width:767.98px`): `height:100vh; height:100dvh; max-height:100dvh;
  bottom:auto; overflow:hidden`, plus `padding` atas/bawah dengan
  `env(safe-area-inset-*)` (termasuk `calc(14px + env(safe-area-inset-bottom))`).
- `.sidebar nav` menjadi area gulir: `flex:1; min-height:0; overflow-y:auto;
  overscroll-behavior:contain; -webkit-overflow-scrolling:touch`. Header
  (logo, outlet, label MENU UTAMA) dan `.sidebar-bottom` memakai `flex:none`,
  jadi footer **bukan fixed** — ia anak terakhir kolom flex dengan jarak aman
  bawah. `.sidebar-bottom` di HP: `margin-top:6px; padding-top:8px`.
- Scroll halaman di belakang tetap dikunci (`document.body.style.overflow =
  'hidden'` saat drawer buka, dikembalikan saat ditutup) dan overlay gelap
  (`.drawer-back`) menutup drawer saat diketuk.
- Menu profil pojok kanan atas (`.role-badge`) tetap memuat **Keluar**; ditambah
  `aria-label="Akun dan peran"` (sebelumnya hanya ikon inisial + title).

Bukti emulator (akun admin, menu terpanjang 9 item) pada 360x640, 390x844,
landscape 640x360 dan 844x390:
- tinggi drawer = tinggi layar (640/844/360/390), `overflow:hidden`,
  `nav` `overflow-y:auto` + `overscroll:contain`, `min-height:0`;
- menu terakhir (`Pengguna`) tercapai dan terlihat penuh setelah digulir;
  footer `Pengaturan`/`Keluar` selalu di dalam layar (bottom 576/780/337/321);
- `position` footer = `static` (bukan fixed); `body overflow` = `hidden` saat
  buka, `visible` setelah overlay diketuk; overlay hilang saat drawer ditutup;
- menu profil: `Keluar` ada di dalam layar (97..339px, tinggi 34px).

### Drawer HP landscape: satu kontainer gulir (22 Des 2026)

Masalah: pada layar pendek (~300-400px) hanya logo, kartu Outlet, judul
"MENU UTAMA" dan "Pengaturan" yang terlihat — daftar menu runtuh karena
`nav` memakai `flex:1; min-height:0` di dalam kolom setinggi layar.

Perbaikan:
- Drawer HP kini **satu kontainer gulir**: `.sidebar` → `height:100vh;
  height:100dvh; max-height:100dvh; overflow-y:auto; overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch`. `nav` dikembalikan ke `flex:none;
  min-height:auto; overflow:visible`; semua anak drawer `flex-shrink:0`
  (logo, outlet, label, menu, profil, Keluar tidak menyusut).
- Footer (Pengaturan, Keluar, profil) tetap anak terakhir alur flex, bukan
  `fixed`; jarak aman `calc(16px + env(safe-area-inset-bottom))` (layar pendek)
  dan `calc(14px + env(...))` (portrait).
- Tombol tutup (X) kini `position:sticky; top:10px; align-self:flex-end;
  margin-bottom:-40px` → tetap di pojok kanan atas saat isi drawer digulir.
- `@media (max-height:500px) and (max-width:1000px)`: logo maks 40px, kartu
  "Outlet aktif" disembunyikan, tinggi tombol 38px, padding rapat, X `top:6px`.
- Breakpoint lembar sempit (rail 70px) dibatasi `min-height:500.02px`, dan blok
  drawer HP ikut berlaku pada `(max-height:500px) and (max-width:1000px)` —
  jadi HP landscape lebar 640-1000px memakai drawer yang bisa digulir, bukan
  rail ikon.

Bukti emulator (akun admin, 9 menu) — drawer = tinggi layar, `nav` `visible`,
seluruh isi di satu kontainer `overflow-y:auto`:

| viewport | drawer/layar | bisa gulir | menu terakhir | Keluar (bottom) | outlet | X saat di bawah |
|---|---|---|---|---|---|---|
| 360x640 | 640/640 | ya | Pengguna ✓ | 576 | tampil | 28 (sticky) |
| 390x844 | 844/844 | tidak perlu | Pengguna ✓ | 681 | tampil | 28 |
| 640x360 | 360/360 | ya | Pengguna ✓ | 300 | disembunyikan | 12 |
| 844x390 | 390/390 | ya | Pengguna ✓ | 332 | disembunyikan | 12 |

Interaksi: klik menu "Pengaturan" → drawer tertutup, `body overflow` kembali
`visible`, judul header jadi "Pengaturan"; overlay diketuk → tertutup; 360px
`scrollWidth 360 = innerWidth`, drawer kanan 300px (tidak ada scroll horizontal).

### Langkah 2 — Header keamanan & CSP (22 Des 2026)

`firebase.json` → satu blok `"source": "**"` berisi:

| header | nilai |
|---|---|
| Content-Security-Policy | `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://apis.google.com https://www.gstatic.com https://www.google.com https://www.recaptcha.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.gstatic.com https://*.googleusercontent.com https://www.google.com; font-src 'self' data:; media-src 'self' blob:; connect-src 'self' https://*.googleapis.com https://*.gstatic.com https://securetoken.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://www.google.com https://apis.google.com https://*.cloudfunctions.net; frame-src 'self' https://accounts.google.com https://*.google.com https://*.firebaseapp.com; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests` |
| Strict-Transport-Security | Firebase Hosting menimpanya sendiri: `max-age=31556926; includeSubDomains; preload` |
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Cross-Origin-Opener-Policy | `same-origin-allow-popups` (popup login Google tetap jalan) |
| Permissions-Policy | `camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` |

`'unsafe-inline'` hanya untuk `style-src` (atribut `style` React); `script-src`
tanpa `'unsafe-inline'`/`'unsafe-eval'`.

Bukti produksi (bundle `index-BD3vXfZe.js`, CSS `index-BYs8P9D1.css`):
- header terpasang di `/`, `/assets/*`, `/fonts/*`, `/sound/*`, `/robots.txt`;
- pemantau `securitypolicyviolation` dipasang sebelum skrip aplikasi, hasil
  **0 pelanggaran** dan **0 error JS** saat: halaman login, login custom-token,
  dashboard (data Firestore tampil, "Omzet hari ini Rp 7.500"), seluruh 8 menu
  (Dashboard, Kasir, Data Barang 24 baris, Barang Masuk 2, Stok Opname 138,
  Biaya Operasional 2, Laporan 3, Pengguna 5), Pengaturan (Akun & Toko),
  scan kamera (`video` 1280px jalan), ekspor CSV (`laporan-harian-2026-12-22.csv`
  terunduh), dan `new Audio('/sound/notif.wav')` termuat (durasi 0.36 s);
- tombol "Masuk dengan Google" membuka popup `accounts.google.com/v3/signin`
  (COOP `same-origin-allow-popups` tidak memblokir) — penyelesaian login tetap
  diuji manual karena butuh kredensial Google.
- `Cache-Control` tidak berubah: `assets`/`fonts` immutable 1 tahun, `sound`/`robots`
  3600 s, `index.html` no-cache.

#### Catatan COOP "would block the window.closed call" & Listen 400 (22 Des 2026)

Header yang benar-benar dikirim produksi:

```
cross-origin-opener-policy: same-origin-allow-popups      (enforce, bukan Report-Only)
cross-origin-embedder-policy: (tidak ada — default unsafe-none)
```

Pesan Console `Cross-Origin-Opener-Policy policy would block the window.closed
call` **bukan** dari header kita. Halaman masuk Google sendiri mengirim
`Cross-Origin-Opener-Policy-Report-Only: same-origin; report-to="AccountsSignInUi"`
(terverifikasi `curl -D -` ke `accounts.google.com/v3/signin/identifier`), dan
Chromium melaporkannya di Console halaman pembuka saat Firebase membaca
`popup.closed`. Bukti bahwa nilai kita bukan penyebabnya: halaman lokal tanpa
header COOP sama sekali (`unsafe-none`) tetap memunculkan 2 baris pesan yang sama
saat popup dibuka. Report-Only tidak memblokir apa pun — `signInWithPopup`
selesai normal. Pesan itu baru hilang kalau alur Google tidak memakai popup:
jalur redirect (`window.open` dipaksa `null` → `auth/popup-blocked` →
`signInWithRedirect`) menavigasi ke `accounts.google.com/v3/signin/...` dengan
**0 baris COOP** di Console.

`Failed to load resource … 400` pada `firestore.googleapis.com/…/Listen/channel`:
diukur dengan CDP (`Network.responseReceived` + `loadingFailed` + body) selama 5
skenario — muat login, login token, semua 8 menu, refresh token, logout lewat
menu profil, login ulang, offline 20 s → online, tab dibekukan 45 s → aktif.
Hasil: **tidak ada satu pun respons 400**. Yang muncul hanya `net::ERR_ABORTED`
pada 2–3 request `Listen/channel` tepat saat logout/teardown (klien menutup
streamnya sendiri) lalu `200` saat listener dibuat ulang, dan
`ERR_INTERNET_DISCONNECTED` selama offline yang pulih dengan `200`. Jadi 400
yang terlihat hanyalah sisa resume kanal yang sudah ditutup; CSP tidak
dilonggarkan untuk ini (pelanggaran CSP akan berbunyi "Refused to connect",
bukan status 400).

## Yang belum diuji (butuh akun/data/perangkat nyata)

- Isian form login dengan klik manual (kredensial sudah diverifikasi lewat
  endpoint Identity Toolkit yang sama, sesi uji disuntik dari token).
- CRUD peran pengguna pada data nyata lewat aplikasi (menu Pengguna).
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

REV-002 (diuji 20 Des 2026 di produksi `biber-food.web.app`, akun admin)
- [x] Cari produk yang sudah ada, buka datanya, ubah dan simpan — "ASTOR mini"
      (SKU-001), harga jual 2.500 → 3.000, tersimpan dan nilai dikembalikan.
- [x] Jumlah entri produk tidak bertambah setelah simpan — `barang` tetap 138
      dokumen; `updatedAt` SKU-001 berubah, bukan dokumen baru.

REV-003 (diuji 20 Des 2026 di produksi)
- [x] Input tanggal, keterangan, dan nominal pengeluaran — 20 Des 2026, uji
      REV-003, Rp 15.000; tersimpan dengan `dibuatOleh` owner@biber.com.
- [x] Data tersimpan dan muncul di rekap periode yang tepat — Harian 1/15.000,
      Mingguan & Bulanan & Tahunan 2/25.000; catatan uji lalu dihapus.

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

REV-006 (diuji 20 Des 2026 di produksi)
- [x] Pengguna dapat menambahkan nama kategori sendiri — "Uji QA" ditambahkan
      dari modal barang, toast konfirmasi, opsi otomatis terpilih.
- [x] Kategori itu dapat dipakai pada produk baru — barang uji tersimpan
      dengan kategori "Uji QA"; setelah reload kategori masih tersedia
      (`pengaturan/kategori`). Data uji sudah dihapus.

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
4. Build produksi `https://biber-food.web.app` sudah memuat semua perbaikan
   (hash asset JS sama dengan `dist/` lokal, diverifikasi 20 Des 2026).
