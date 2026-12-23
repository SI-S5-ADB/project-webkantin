// Uji helper Riwayat Transaksi: rentang hari lokal, sanitasi tanpa HPP,
// ringkasan, pencarian, dan label "SALINAN" pada teks struk.
import { describe, expect, it } from 'vitest'
import {
  BATAS_RIWAYAT,
  bersihkanTransaksi,
  formatJam,
  geserTanggal,
  hitungRingkasanRiwayat,
  rentangHari,
  ringkasItem,
  saringRiwayat,
} from '../src/riwayat'
import { strukTeks } from '../src/struk'
import { boleh } from '../src/peran'

describe('rentangHari & geserTanggal', () => {
  it('menghitung awal hari sampai awal hari berikutnya (lokal)', () => {
    const r = rentangHari('2026-12-23')
    expect(r.mulai).toEqual(new Date(2026, 11, 23, 0, 0, 0, 0))
    expect(r.akhir).toEqual(new Date(2026, 11, 24, 0, 0, 0, 0))
  })

  it('menolak tanggal tidak valid atau format salah', () => {
    expect(rentangHari('')).toBeNull()
    expect(rentangHari('2026-02-31')).toBeNull()
    expect(rentangHari('23-12-2026')).toBeNull()
  })

  it('menggeser tanggal melewati batas bulan', () => {
    expect(geserTanggal('2026-12-01', -1)).toBe('2026-11-30')
    expect(geserTanggal('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('bersihkanTransaksi (tanpa HPP)', () => {
  it('membuang hargaModal/HPP dan mengonversi Timestamp ke Date', () => {
    const tgl = new Date(2026, 11, 23, 14, 7, 0)
    const hasil = bersihkanTransaksi('trx12345678', {
      waktu: { toDate: () => tgl },
      kasir: 'kasir@toko.id',
      metode: 'qris',
      total: 10000,
      bayar: 10000,
      kembalian: 0,
      hpp: 6000,
      items: [
        { kode: 'A1', nama: 'Teh Manis', qty: 2, hargaJual: 5000, hargaModal: 3000 },
      ],
    })
    expect(hasil.waktu).toEqual(tgl)
    expect(hasil.hpp).toBeUndefined()
    expect(hasil.items).toEqual([{ kode: 'A1', nama: 'Teh Manis', qty: 2, hargaJual: 5000 }])
    expect('hargaModal' in hasil.items[0]).toBe(false)
  })
})

describe('hitungRingkasanRiwayat & saringRiwayat', () => {
  const daftar = [
    {
      id: 'abcdef1234',
      kasir: 'ani@toko.id',
      metode: 'tunai',
      total: 15000,
      items: [
        { nama: 'Nasi Goreng', qty: 1, hargaJual: 12000 },
        { nama: 'Es Teh', qty: 1, hargaJual: 3000 },
      ],
    },
    {
      id: '9998887776',
      kasir: 'budi@toko.id',
      metode: 'qris',
      total: 5000,
      items: [{ nama: 'Astor Mini', qty: 2, hargaJual: 2500 }],
    },
  ]

  it('menghitung jumlah transaksi, omzet, dan total item tanpa HPP', () => {
    expect(hitungRingkasanRiwayat(daftar)).toEqual({ jumlah: 2, omzet: 20000, item: 4 })
  })

  it('menyaring berdasarkan kode, kasir, metode, atau nama item', () => {
    expect(saringRiwayat(daftar, '#abcdef')).toHaveLength(1)
    expect(saringRiwayat(daftar, 'budi')).toHaveLength(1)
    expect(saringRiwayat(daftar, 'qris')).toHaveLength(1)
    expect(saringRiwayat(daftar, 'nasi')).toHaveLength(1)
    expect(saringRiwayat(daftar, '')).toHaveLength(2)
  })

  it('memformat jam dan ringkasan item dengan aman', () => {
    expect(formatJam(new Date(2026, 11, 23, 8, 5))).toBe('08:05')
    expect(formatJam(null)).toBe('-')
    expect(ringkasItem(daftar[0].items)).toBe('Nasi Goreng +1 lain')
    expect(ringkasItem(daftar[1].items)).toBe('Astor Mini')
    expect(ringkasItem([])).toBe('-')
  })
})

describe('batas, hak akses, dan label salinan struk', () => {
  it('batas baca riwayat satu hari adalah 200', () => {
    expect(BATAS_RIWAYAT).toBe(200)
  })

  it('hanya admin dan operator yang boleh membuka riwayat', () => {
    expect(boleh('admin', 'riwayat')).toBe(true)
    expect(boleh('operator', 'riwayat')).toBe(true)
    expect(boleh('kasir', 'riwayat')).toBe(false)
    expect(boleh('menunggu', 'riwayat')).toBe(false)
    expect(boleh('ditolak', 'riwayat')).toBe(false)
  })

  it('teks struk salinan diberi penanda SALINAN, struk biasa tidak', () => {
    const trx = {
      id: 'abcdef1234',
      waktu: new Date(2026, 11, 23, 9, 5),
      kasir: 'kasir@toko.id',
      metode: 'tunai',
      total: 5000,
      bayar: 5000,
      kembalian: 0,
      items: [{ nama: 'Astor', qty: 2, hargaJual: 2500 }],
    }
    expect(strukTeks({ trx, salinan: true })).toContain('*** SALINAN ***')
    expect(strukTeks({ trx })).not.toContain('SALINAN')
  })
})
