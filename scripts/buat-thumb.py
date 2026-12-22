#!/usr/bin/env python3
"""Buat thumbnail WebP ~200px (<15 KB) untuk daftar barang.

Dipakai sekali (atau saat ada foto baru): python3 scripts/buat-thumb.py
Hasil: public/img/produk/thumb/<KODE>.webp — gambar asli di public/img/produk/
tidak diubah dan tetap dipakai untuk tampilan besar.
"""
import glob
import os
import sys

from PIL import Image

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUMBER = os.path.join(AKAR, 'public', 'img', 'produk')
TUJUAN = os.path.join(SUMBER, 'thumb')
SISI = 200
BATAS_KB = 15


def simpan(im, path, kualitas):
    im.save(path, 'WEBP', quality=kualitas, method=6)


def main():
    os.makedirs(TUJUAN, exist_ok=True)
    berkas = sorted(glob.glob(os.path.join(SUMBER, '*.webp')))
    if not berkas:
        print('Tidak ada berkas .webp di', SUMBER)
        return 1
    total = 0
    for asal in berkas:
        nama = os.path.basename(asal)
        keluar = os.path.join(TUJUAN, nama)
        im = Image.open(asal).convert('RGB')
        im.thumbnail((SISI, SISI), Image.Resampling.LANCZOS)
        # Turunkan kualitas sampai di bawah batas ukuran.
        for kualitas in (78, 72, 66, 60, 54, 48):
            simpan(im, keluar, kualitas)
            ukuran = os.path.getsize(keluar)
            if ukuran <= BATAS_KB * 1024:
                break
        total += ukuran
        print(f'{nama:16s} {im.size[0]}x{im.size[1]}  {ukuran / 1024:5.1f} KB  q={kualitas}')
    print(f'\n{len(berkas)} thumbnail, total {total / 1024:.0f} KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
