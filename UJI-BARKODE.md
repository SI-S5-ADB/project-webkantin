# Uji Barcode — REV-007 & REV-008

Dokumen ini adalah lembar uji kompatibilitas scanner/barcode. Isi kolom "Hasil"
setelah pengujian dengan perangkat nyata; jangan dicentang sebelum diuji.

## Cara aplikasi membaca barcode

- **Scanner USB (1D/2D):** perangkat bertindak seperti keyboard — mengetik kode
  lalu menekan Enter. Di halaman **Kasir**, ketikan itu ditangkap dan barang
  dengan `barcode` (atau `kode` SKU) yang sama masuk keranjang. Jika fokus sedang
  di kolom input, pindai tetap bisa dilakukan dengan menekan Enter di kolom
  pencarian: kode yang cocok akan masuk keranjang.
- **Kamera (HP/tablet):** tombol **Scan barcode** di Kasir membuka modal kamera
  belakang. Mesin deteksi: `BarcodeDetector` bawaan browser bila tersedia
  (Chrome/Edge/Android); kalau tidak, pustaka `@zxing/browser` dimuat saat modal
  dibuka (impor dinamis). Format yang dikenali: **EAN-13, Code 128, QR**.
- **Mode beruntun:** kamera tidak menutup setelah satu kode. Setiap barcode yang
  cocok langsung masuk keranjang (qty +1) dengan bunyi bip + getar; kode yang
  sama diabaikan selama 1 detik supaya tidak dobel. Tombol **Selesai** menutup
  kamera.
- **Barcode tidak ditemukan:** modal menampilkan pesan dan toast, kamera tetap
  terbuka, dan tersedia kolom **Input manual** sebagai cadangan.
- **Senter/torch:** tombol muncul bila perangkat melaporkan dukungan torch.
- **Izin ditolak / tanpa kamera:** pesan bahasa Indonesia (izin ditolak, kamera
  tidak ditemukan, kamera sedang dipakai aplikasi lain).
- **Stream kamera** dihentikan saat modal ditutup atau halaman ditinggalkan.
- **Isi barcode produk:** kolom "Barcode (opsional)" pada form Data Barang punya
  tombol **Scan** yang mengisi kolom itu dari kamera, dan menampilkan peringatan
  bila barcode tersebut sudah dipakai barang lain. Bila produk tidak punya
  barcode pabrik, boleh memakai kode SKU barang tersebut.

## Langkah uji

1. Isi barcode pada beberapa barang (Data Barang → Edit → Barcode, atau tombol
   Scan di form).
2. Buka Kasir, pindai tiap contoh barcode dengan scanner USB, periksa keranjang
   dan stok berkurang setelah transaksi disimpan.
3. Ulangi dengan kamera (tombol **Scan barcode**): beberapa barcode berbeda
   masuk keranjang berturut-turut tanpa menutup kamera; barcode yang sama
   terbaca dua kali dalam 1 detik hanya menambah 1.
4. Pindai barcode yang belum terdaftar: muncul pesan "Barcode … tidak
   ditemukan" dan kolom input manual tetap bisa dipakai.
5. Uji tombol Senter (bila ada), izin kamera ditolak, dan perangkat tanpa kamera.
6. Uji tombol Scan di form Data Barang, termasuk peringatan barcode kembar.

## Tabel hasil uji

Status awal: **belum diuji** (butuh perangkat nyata). Di browser otomasi
(headless) kamera tidak tersedia; alur kamera diuji dengan stream kamera palsu
(canvas berisi EAN-13) dan berhasil membaca kode serta menambah keranjang.

| Format | Contoh | Scanner USB 1D | Scanner USB 2D | Kamera | Catatan |
|---|---|---|---|---|---|
| EAN-13 | barcode kemasan snack | belum diuji | belum diuji | belum diuji | target utama REV-007 |
| EAN-8 | kemasan kecil | belum diuji | belum diuji | belum diuji | BarcodeDetector belum tentu mendukung; ZXing bisa |
| UPC-A | produk impor | belum diuji | belum diuji | belum diuji | |
| Code 128 | label internal / SKU | belum diuji | belum diuji | belum diuji | |
| Code 39 | label lama | belum diuji | belum diuji | belum diuji | BarcodeDetector belum tentu mendukung; ZXing bisa |
| QR Code (2D) | kode kotak | tidak didukung (scanner 1D) | belum diuji | belum diuji | butuh scanner 2D atau kamera |
| Data Matrix (2D) | kode kotak kecil | tidak didukung (scanner 1D) | belum diuji | belum diuji | dukungan browser terbatas |

Kolom **Kamera** berlaku untuk kedua mesin (BarcodeDetector atau ZXing);
tuliskan di kolom Catatan mesin mana yang aktif bila perlu.

## Catatan pembelian scanner

- Scanner 1D cukup untuk barcode garis (EAN/UPC/Code 128) dan paling murah.
- Scanner 2D diperlukan bila client ingin membaca QR/Data Matrix. Aplikasi tidak
  perlu diubah: keduanya mengirim teks + Enter seperti keyboard.
- Kamera HP/tablet sudah bisa dipakai tanpa scanner, cocok untuk tablet kasir.
- Uji perangkat sebelum membeli, sesuai catatan pada dokumen revisi.
