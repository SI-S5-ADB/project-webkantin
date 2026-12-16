# Uji Barcode — REV-007 & REV-008

Dokumen ini adalah lembar uji kompatibilitas scanner/barcode. Isi kolom "Hasil"
setelah pengujian dengan perangkat nyata; jangan dicentang sebelum diuji.

## Cara aplikasi membaca barcode

- **Scanner USB (1D/2D):** perangkat bertindak seperti keyboard — mengetik kode
  lalu menekan Enter. Di halaman **Kasir**, ketikan itu ditangkap dan barang
  dengan `barcode` (atau `kode` SKU) yang sama masuk keranjang. Jika fokus sedang
  di kolom input, pindai tetap bisa dilakukan dengan menekan Enter di kolom
  pencarian: kode yang cocok akan masuk keranjang.
- **Kamera:** tombol **Scan barcode** di Kasir membuka pemindaian kamera memakai
  API `BarcodeDetector` (Chrome/Edge/Android). Dukungan format 1D/2D tergantung
  perangkat dan browser; bila API tidak tersedia, aplikasi menampilkan pesan.
- **Isi barcode produk:** kolom "Barcode (opsional)" pada form Data Barang. Bila
  produk tidak punya barcode pabrik, boleh memakai kode SKU barang tersebut.

## Langkah uji

1. Isi barcode pada beberapa barang (Data Barang → Edit → Barcode).
2. Buka Kasir, pindai tiap contoh barcode, periksa keranjang dan stok berkurang
   setelah transaksi disimpan.
3. Pindai barcode yang belum terdaftar, pastikan muncul pesan
   "Barcode … tidak dikenali".
4. Ulangi lewat kamera (tombol Scan barcode) untuk format 2D.

## Tabel hasil uji

Status awal: **belum diuji** (butuh perangkat nyata).

| Format | Contoh | Scanner USB 1D | Scanner USB 2D | Kamera (BarcodeDetector) | Catatan |
|---|---|---|---|---|---|
| EAN-13 | barcode kemasan snack | belum diuji | belum diuji | belum diuji | |
| EAN-8 | kemasan kecil | belum diuji | belum diuji | belum diuji | |
| UPC-A | produk impor | belum diuji | belum diuji | belum diuji | |
| Code 128 | label internal / SKU | belum diuji | belum diuji | belum diuji | |
| Code 39 | label lama | belum diuji | belum diuji | belum diuji | |
| QR Code (2D) | kode kotak | tidak didukung (scanner 1D) | belum diuji | belum diuji | butuh scanner 2D atau kamera |
| Data Matrix (2D) | kode kotak kecil | tidak didukung (scanner 1D) | belum diuji | belum diuji | dukungan browser terbatas |

## Catatan pembelian scanner

- Scanner 1D cukup untuk barcode garis (EAN/UPC/Code 128) dan paling murah.
- Scanner 2D diperlukan bila client ingin membaca QR/Data Matrix. Aplikasi tidak
  perlu diubah: keduanya mengirim teks + Enter seperti keyboard.
- Uji perangkat sebelum membeli, sesuai catatan pada dokumen revisi.
